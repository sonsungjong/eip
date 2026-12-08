import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const DUMMY_HASH = `scrypt$32768$8$1$${"00".repeat(16)}$${"00".repeat(64)}`;
const USERNAME_PATTERN = /^[a-z][a-z0-9._-]{2,31}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.name = "AuthError";
        this.status = status;
    }
}

export function normalizeEmail(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateCredentials(input, { registration = false } = {}) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new AuthError("입력 내용을 확인해 주세요.");
    }
    const email = normalizeEmail(input.email);
    const password = input.password;
    const validEmail = email.length <= 254 && EMAIL_PATTERN.test(email);
    if (!validEmail && (registration || !USERNAME_PATTERN.test(email))) {
        throw new AuthError(registration ? "올바른 이메일 주소를 입력해 주세요." : "이메일 또는 관리자 아이디를 입력해 주세요.");
    }
    if (typeof password !== "string" || password.length < (registration ? 10 : 1) || password.length > 128) {
        throw new AuthError(registration ? "비밀번호는 10자 이상 128자 이하로 입력해 주세요." : "아이디 또는 비밀번호를 확인해 주세요.");
    }
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (registration && (name.length < 2 || name.length > 60 || /[\x00-\x1f\x7f]/.test(name))) {
        throw new AuthError("이름은 2자 이상 60자 이하로 입력해 주세요.");
    }
    return { email, password, name };
}

export function validateAdminCredentials(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new AuthError("관리자 정보를 확인해 주세요.");
    const username = normalizeEmail(input.username);
    const email = normalizeEmail(input.email) || `${username}@classroom.local`;
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!USERNAME_PATTERN.test(username)) throw new AuthError("관리자 아이디는 영문 소문자로 시작하는 3~32자의 영문, 숫자, 점, 밑줄, 하이픈으로 입력해 주세요.");
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw new AuthError("관리자 이메일을 확인해 주세요.");
    if (name.length < 2 || name.length > 60 || /[\x00-\x1f\x7f]/.test(name)) throw new AuthError("관리자 이름을 확인해 주세요.");
    if (typeof input.password !== "string" || input.password.length < 4 || input.password.length > 128) throw new AuthError("관리자 비밀번호는 4자 이상 128자 이하로 입력해 주세요.");
    return { username, email, name, password: input.password };
}

export async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64, SCRYPT_OPTIONS);
    return `scrypt$32768$8$1$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password, encodedHash) {
    const value = encodedHash || DUMMY_HASH;
    const parts = value.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt" || parts[1] !== "32768" || parts[2] !== "8" || parts[3] !== "1" || !/^[a-f0-9]{32}$/.test(parts[4]) || !/^[a-f0-9]{128}$/.test(parts[5])) {
        await scrypt(password, "invalid-password-hash", 64, SCRYPT_OPTIONS);
        return false;
    }
    const actual = await scrypt(password, parts[4], 64, SCRYPT_OPTIONS);
    return timingSafeEqual(actual, Buffer.from(parts[5], "hex")) && Boolean(encodedHash);
}

export function digestToken(value) {
    return createHash("sha256").update(value).digest("hex");
}

export function publicUser(row) {
    const user = { id: row.id, name: row.name, email: row.email, role: row.role, status: row.status };
    if (row.username) user.username = row.username;
    return user;
}

export function assertSameOrigin(request) {
    const origin = request.headers.get("origin");
    let expected;
    try {
        expected = new URL(process.env.APP_ORIGIN || request.url).origin;
    } catch {
        throw new AuthError("서버 주소 설정을 확인해 주세요.", 503);
    }
    if (!origin || origin !== expected || request.headers.get("sec-fetch-site") === "cross-site") {
        throw new AuthError("허용되지 않은 요청입니다.", 403);
    }
}

export async function readJsonBody(request) {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
        throw new AuthError("JSON 형식의 요청이 필요합니다.", 415);
    }
    const declaredSize = Number(request.headers.get("content-length") || 0);
    if (declaredSize > 8192) throw new AuthError("요청 내용이 너무 큽니다.", 413);
    const reader = request.body?.getReader();
    const chunks = [];
    let size = 0;
    if (reader) {
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > 8192) {
                    await reader.cancel();
                    throw new AuthError("요청 내용이 너무 큽니다.", 413);
                }
                chunks.push(Buffer.from(value));
            }
        } finally {
            reader.releaseLock();
        }
    }
    const text = Buffer.concat(chunks).toString("utf8");
    try {
        return JSON.parse(text);
    } catch {
        throw new AuthError("입력 내용을 확인해 주세요.");
    }
}
