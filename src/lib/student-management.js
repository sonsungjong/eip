import { AuthError, publicUser } from './auth-validation.js';

// The caller owns the transaction so account changes and session revocation commit together.
export async function updateStudentStatus(client, { status, adminId, studentId }) {
    if (!['active', 'pending', 'blocked'].includes(status)) throw new AuthError('올바른 승인 상태를 선택해 주세요.');
    const result = await client.query(
        `UPDATE eip.users SET status = $1::varchar, updated_at = now(),
           approved_at = CASE WHEN $1::varchar = 'active' THEN now() ELSE approved_at END,
           approved_by = CASE WHEN $1::varchar = 'active' THEN $2::uuid ELSE approved_by END
         WHERE id = $3::uuid AND role = 'student' RETURNING id, name, email, role, status`,
        [status, adminId, studentId],
    );
    if (!result.rows[0]) throw new AuthError('학생을 찾을 수 없습니다.', 404);
    if (status !== 'active') await client.query('DELETE FROM eip.sessions WHERE user_id = $1::uuid', [studentId]);
    return publicUser(result.rows[0]);
}
