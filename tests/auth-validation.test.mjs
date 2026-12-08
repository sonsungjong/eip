import test from "node:test";
import assert from "node:assert/strict";
import { assertSameOrigin, AuthError, digestToken, hashPassword, normalizeEmail, publicUser, readJsonBody, validateAdminCredentials, validateCredentials, verifyPassword } from "../src/lib/auth-validation.js";

test("student registration normalizes email and enforces input bounds", () => {
    assert.equal(normalizeEmail(" STUDENT@Example.COM "), "student@example.com");
    assert.equal(validateCredentials({ name: "학생 이름", email: "student@example.com", password: "a-long-password" }, { registration: true }).name, "학생 이름");
    for (const input of [{ name: "a", email: "a@b.com", password: "a-long-password" }, { name: "student", email: "not-email", password: "a-long-password" }, { name: "student", email: "a@b.com", password: "short" }, { name: "student", email: "a@b.com", password: "x".repeat(129) }]) {
        assert.throws(() => validateCredentials(input, { registration: true }), AuthError);
    }
});

test("admin username login does not loosen student registration", () => {
    assert.equal(validateCredentials({ email: " ADMIN ", password: "1234" }).email, "admin");
    assert.throws(() => validateCredentials({ name: "Student", email: "admin", password: "a-long-password" }, { registration: true }), AuthError);
    assert.throws(() => validateCredentials({ name: "Student", email: "student@example.com", password: "1234" }, { registration: true }), AuthError);
    assert.throws(() => validateCredentials({ email: "admin' OR 1=1", password: "1234" }), AuthError);
    const admin = validateAdminCredentials({ username: "ADMIN", name: "관리자", password: "1234" });
    assert.equal(admin.username, "admin");
    assert.equal(admin.email, "admin@classroom.local");
    assert.throws(() => validateAdminCredentials({ username: "admin", name: "관리자", password: "123" }), AuthError);
    assert.equal(publicUser({ id: "admin-id", username: "admin", role: "admin" }).username, "admin");
});

test("scrypt hashes are salted and reject wrong, absent and malformed hashes", async () => {
    const first = await hashPassword("a-long-password");
    const second = await hashPassword("a-long-password");
    assert.notEqual(first, second);
    assert.equal(await verifyPassword("a-long-password", first), true);
    assert.equal(await verifyPassword("wrong-password", first), false);
    assert.equal(await verifyPassword("a-long-password", null), false);
    assert.equal(await verifyPassword("a-long-password", "scrypt$bad"), false);
});

test("public user strips password and session credentials", () => {
    assert.deepEqual(publicUser({ id: "id", name: "Student", email: "a@b.com", role: "student", status: "pending", password_hash: "secret", token: "token" }), { id: "id", name: "Student", email: "a@b.com", role: "student", status: "pending" });
    assert.equal(digestToken("token").length, 64);
});

test("mutation origin guard rejects foreign and missing origins", () => {
    const previous = process.env.APP_ORIGIN;
    process.env.APP_ORIGIN = "http://localhost:3000";
    try {
        assert.doesNotThrow(() => assertSameOrigin(new Request("http://localhost:3000/api/auth/login", { headers: { origin: "http://localhost:3000" } })));
        assert.throws(() => assertSameOrigin(new Request("http://localhost:3000/api/auth/login", { headers: { origin: "https://evil.example" } })), AuthError);
        assert.throws(() => assertSameOrigin(new Request("http://localhost:3000/api/auth/login")), AuthError);
    } finally {
        if (previous === undefined) delete process.env.APP_ORIGIN;
        else process.env.APP_ORIGIN = previous;
    }
});

test("JSON requests enforce content type, parse validity and size limit", async () => {
    assert.deepEqual(await readJsonBody(new Request("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: '{"ok":true}' })), { ok: true });
    await assert.rejects(() => readJsonBody(new Request("http://localhost/", { method: "POST", body: "test" })), AuthError);
    await assert.rejects(() => readJsonBody(new Request("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: "{" })), AuthError);
    await assert.rejects(() => readJsonBody(new Request("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: "x".repeat(9000) }) })), AuthError);
});
