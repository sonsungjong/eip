import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import { digestToken, hashPassword, verifyPassword } from "../src/lib/auth-validation.js";
import { updateStudentStatus } from "../src/lib/student-management.js";

// Opt in explicitly: EIP_DB_TESTS=1 node --env-file=.env --test tests/auth-db.test.mjs
test("PostgreSQL account, session and progress contracts", { skip: process.env.EIP_DB_TESTS !== "1" }, async () => {
    assert.ok(process.env.DATABASE_URL, "DATABASE_URL must be set for the integration test");
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
    const id = randomUUID();
    const adminId = randomUUID();
    let transactionStarted = false;
    await client.connect();
    try {
        await client.query("BEGIN");
        transactionStarted = true;
        const passwordHash = await hashPassword("integration-test-password");
        const inserted = await client.query(
            `INSERT INTO eip.users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)
             RETURNING id, role, status, password_hash`,
            [id, "Integration Student", `integration-${id}@example.invalid`, passwordHash],
        );
        assert.equal(inserted.rows[0].role, "student");
        assert.equal(inserted.rows[0].status, "pending");
        assert.equal(await verifyPassword("integration-test-password", inserted.rows[0].password_hash), true);

        await client.query("SAVEPOINT invalid_status");
        await assert.rejects(client.query("UPDATE eip.users SET status = 'unrestricted' WHERE id = $1", [id]), { code: "23514" });
        await client.query("ROLLBACK TO SAVEPOINT invalid_status");

        const username = `test_${adminId.replaceAll('-', '').slice(0, 16)}`;
        await client.query("SAVEPOINT student_username");
        await assert.rejects(client.query("UPDATE eip.users SET username = $1 WHERE id = $2", [username, id]), { code: "23514" });
        await client.query("ROLLBACK TO SAVEPOINT student_username");
        await client.query(
            `INSERT INTO eip.users (id, name, email, password_hash, username, role, status)
             VALUES ($1, 'Integration Admin', $2, $3, $4, 'admin', 'active')`,
            [adminId, `integration-${adminId}@example.invalid`, passwordHash, username],
        );
        const usernameLogin = await client.query(
            "SELECT id FROM eip.users WHERE email = $1 OR (role = 'admin' AND username = $1)",
            [username],
        );
        assert.equal(usernameLogin.rows.length, 1);
        assert.equal(usernameLogin.rows[0].id, adminId);
        await client.query("SAVEPOINT unique_username");
        await assert.rejects(client.query(
            `INSERT INTO eip.users (id, name, email, password_hash, username, role, status)
             VALUES ($1, 'Duplicate Admin', $2, $3, $4, 'admin', 'active')`,
            [randomUUID(), `duplicate-${adminId}@example.invalid`, passwordHash, username],
        ), { code: "23505" });
        await client.query("ROLLBACK TO SAVEPOINT unique_username");

        const token = randomBytes(32).toString("hex");
        await client.query("INSERT INTO eip.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [digestToken(token), id]);
        const lookup = () => client.query(
            `SELECT u.id FROM eip.sessions s JOIN eip.users u ON u.id = s.user_id
             WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'active'`,
            [digestToken(token)],
        );
        assert.equal((await lookup()).rows.length, 0, "Pending users cannot authenticate");
        const approved = await updateStudentStatus(client, { status: 'active', adminId, studentId: id });
        assert.equal(approved.status, 'active');
        const approvalMetadata = await client.query('SELECT approved_by, approved_at FROM eip.users WHERE id = $1', [id]);
        assert.equal(approvalMetadata.rows[0].approved_by, adminId);
        assert.ok(approvalMetadata.rows[0].approved_at instanceof Date);
        assert.equal((await lookup()).rows[0].id, id);
        const blocked = await updateStudentStatus(client, { status: 'blocked', adminId, studentId: id });
        assert.equal(blocked.status, 'blocked');
        assert.equal((await lookup()).rows.length, 0, "Blocked users cannot use existing sessions");
        assert.equal((await client.query('SELECT count(*)::integer AS count FROM eip.sessions WHERE user_id = $1', [id])).rows[0].count, 0, 'Blocking must delete existing sessions');
        await updateStudentStatus(client, { status: 'active', adminId, studentId: id });
        await client.query("INSERT INTO eip.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [digestToken(token), id]);
        await client.query("UPDATE eip.sessions SET expires_at = now() - interval '1 minute' WHERE user_id = $1", [id]);
        assert.equal((await lookup()).rows.length, 0, "Expired sessions are rejected");
        const pending = await updateStudentStatus(client, { status: 'pending', adminId, studentId: id });
        assert.equal(pending.status, 'pending');
        assert.equal((await client.query('SELECT count(*)::integer AS count FROM eip.sessions WHERE user_id = $1', [id])).rows[0].count, 0);
        await assert.rejects(() => updateStudentStatus(client, { status: 'blocked', adminId, studentId: adminId }), { status: 404 });

        await client.query("INSERT INTO eip.student_progress (user_id, lesson_id, completed) VALUES ($1, 'lecture-01', true)", [id]);
        const progress = await client.query(
            `INSERT INTO eip.student_progress (user_id, lesson_id, completed) VALUES ($1, 'lecture-01', false)
             ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed = EXCLUDED.completed
             RETURNING lesson_id AS "resourceId", completed`,
            [id],
        );
        assert.deepEqual(progress.rows[0], { resourceId: "lecture-01", completed: false });
    } finally {
        if (transactionStarted) await client.query("ROLLBACK");
        const remaining = await client.query("SELECT id FROM eip.users WHERE id = ANY($1::uuid[])", [[id, adminId]]);
        await client.end();
        assert.equal(remaining.rows.length, 0, "Integration records must not remain after the test");
    }
});
