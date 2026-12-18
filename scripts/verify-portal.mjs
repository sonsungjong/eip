import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { chromium, expect } from '@playwright/test';
import pg from 'pg';
import { digestToken, hashPassword } from '../src/lib/auth-validation.js';

process.loadEnvFile('.env');
const baseURL = process.env.EIP_TEST_URL || 'http://localhost:3000';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const runId = randomUUID();
const adminId = randomUUID();
const adminEmail = `eip-ui-admin-${runId}@example.invalid`;
const studentEmail = `eip-ui-student-${runId}@example.invalid`;
const password = randomBytes(18).toString('base64url');
const testIds = [adminId];
const errors = [];
let browser;
await mkdir('.tmp/screenshots', { recursive: true });

async function screenshot(page, name) {
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  await page.screenshot({ path: `.tmp/screenshots/${name}.png`, fullPage: true, caret: 'initial', animations: 'disabled' });
  const layout = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, images: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')) }));
  assert.ok(layout.scroll <= layout.width + 1, `${name}: horizontal overflow ${JSON.stringify(layout)}`);
  assert.deepEqual(layout.images, [], `${name}: unloaded images`);
}

async function login(page, email, secret = password) {
  await page.goto(`${baseURL}/login`);
  await page.locator('[name=email]').fill(email);
  await page.locator('[name=password]').fill(secret);
  await page.getByRole('button', { name: '로그인', exact: true }).last().click();
  await expect(page).toHaveURL(`${baseURL}/`);
  await expect(page.locator('.course-card')).toHaveCount(2);
}

async function checkArticleTables(page) {
  const tables = page.locator('.learning-article table:visible');
  await expect(tables.first()).toBeVisible();
  const gaps = await tables.evaluateAll(items => items.map(table =>
    table.parentElement.getBoundingClientRect().right - table.rows[0].getBoundingClientRect().right
  ));
  assert.ok(gaps.every(gap => gap <= 1), 'Table rows must fill the available width');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

try {
  await pool.query(`INSERT INTO eip.users(id,name,email,password_hash,role,status,approved_at) VALUES($1,$2,$3,$4,'admin','active',now())`, [adminId, '검증관리자', adminEmail, await hashPassword(password)]);
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const student = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } });
  const teacher = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } });
  const page = await student.newPage();
  const admin = await teacher.newPage();
  for (const p of [page, admin]) p.on('pageerror', error => errors.push(error.message));

  for (const route of ['/', '/courses/written', '/courses/practical', '/lectures', '/library', '/admin', '/learn/c']) {
    const response = await student.request.get(route, { maxRedirects: 0 });
    assert.equal(response.status(), 307, `guest protection ${route}`);
  }
  assert.equal((await student.request.get('/api/admin/students')).status(), 401);
  assert.equal((await student.request.get('/api/progress')).status(), 401);
  assert.equal((await student.request.get('/api/downloads/SQL_Quiz2_Questions.docx')).status(), 401);
  assert.equal((await student.request.post('/api/auth/login', { data: { email: adminEmail, password }, headers: { Origin: 'https://foreign.invalid' } })).status(), 403);
  await page.goto('/login');
  await screenshot(page, 'login-desktop');
  await page.getByRole('button', { name: '수강생 가입', exact: true }).click();
  await page.locator('[name=name]').fill('테스트학생');
  await page.locator('[name=email]').fill(studentEmail);
  await page.locator('[name=password]').fill(password);
  await page.getByRole('button', { name: '가입 신청하기', exact: true }).click();
  await expect(page.getByRole('heading', { name: '가입 신청이 완료됐어요.' })).toBeVisible();
  const registered = await pool.query('SELECT id,status FROM eip.users WHERE email=$1', [studentEmail]);
  assert.equal(registered.rows[0].status, 'pending');
  testIds.push(registered.rows[0].id);
  await page.getByRole('button', { name: '로그인으로 돌아가기' }).click();
  await page.locator('[name=email]').fill(studentEmail);
  await page.locator('[name=password]').fill(password);
  await page.getByRole('button', { name: '로그인', exact: true }).last().click();
  await expect(page.locator('.form-message[role=alert]')).toContainText('승인');

  await login(admin, adminEmail);
  await admin.goto('/admin');
  await admin.getByRole('textbox', { name: '학생 이름 또는 이메일 검색' }).fill(studentEmail);
  const row = admin.locator('tbody tr').filter({ hasText: studentEmail });
  await expect(row).toHaveCount(1);
  await row.getByRole('button', { name: '승인', exact: true }).click();
  await expect(row).toContainText('이용 중');
  await screenshot(admin, 'admin-desktop');

  await login(page, studentEmail);
  assert.equal((await student.request.get('/api/admin/students')).status(), 403);
  const cookie = (await student.cookies()).find(c => c.name === 'eip_session');
  assert.ok(cookie.httpOnly && cookie.sameSite === 'Lax');
  await screenshot(page, 'dashboard-desktop');
  await page.getByRole('button', { name: '학습 내용 검색', exact: true }).click();
  await page.getByRole('textbox', { name: '학습 내용 검색' }).fill('SQL');
  await expect(page.getByRole('dialog')).toContainText('SQL');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '학습 내용 검색', exact: true })).toBeFocused();

  await page.goto('/courses/practical#practical-01');
  await expect(page.locator('#practical-01')).toHaveAttribute('open', '');
  const orientation = page.locator('#practical-01 a[download]');
  await expect(orientation).toBeVisible();
  const orientationHref = await orientation.getAttribute('href');
  await page.locator('#practical-01').getByRole('button', { name: '차시 학습 완료', exact: true }).click();
  await expect(page.locator('#practical-01').getByRole('button', { name: '학습 완료 취소', exact: true })).toBeVisible();
  assert.ok((await (await student.request.get('/api/progress')).json()).items.some(i => i.resourceId === 'practical-01' && i.completed));
  await screenshot(page, 'practical-desktop');
  await page.locator('#practical-01').getByRole('link', { name: '요구사항 확인' }).click();
  await expect(page.locator('.learning-article')).toContainText('요구사항 확인');
  await checkArticleTables(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await checkArticleTables(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/quizzes');
  await page.locator('.resource-row').filter({ hasText: '요구사항 확인' }).click();
  await expect(page.locator('.learning-article')).toContainText('요구사항 확인');
  await checkArticleTables(page);
  await page.goto('/courses/written');
  await expect(page.locator('h1')).toContainText('필기');
  const curriculumTab = page.getByRole('button', { name: '커리큘럼', exact: true });
  await expect(curriculumTab).toHaveAttribute('aria-pressed', 'true');
  const writtenOT = page.locator('#written-chapter-00 a[download]');
  await expect(writtenOT).toHaveText(/00\s*OT\s*PPTX/);
  await expect(writtenOT).toHaveAttribute('href', orientationHref);
  const downloaded = page.waitForEvent('download');
  await writtenOT.click();
  const pptx = await downloaded;
  assert.equal(await pptx.failure(), null);
  assert.equal(pptx.suggestedFilename(), await writtenOT.getAttribute('download'));
  await expect(page.locator('.chapter-name').nth(1)).toHaveText('01 요구사항 확인');
  await expect(page.locator('.chapter-name').nth(2)).toHaveText('02 화면 설계');
  await expect(page.locator('.session-item')).toHaveCount(0);
  await page.locator('#written-chapter-01 a').click();
  await expect(page.locator('.learning-article h1')).toContainText('요구사항 확인');
  await checkArticleTables(page);
  await page.locator('.reader-topbar a').click();
  await page.getByRole('button', { name: '과목별 학습자료' }).click();
  await expect(page.getByRole('link', { name: '요구사항 확인' })).toHaveAttribute('href', '/courses/written/01');
  await curriculumTab.click();
  await page.getByRole('button', { name: '요구사항 확인 학습 완료', exact: true }).click();
  await expect(page.locator('#written-chapter-01 button')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#written-chapter-01 button')).toHaveAttribute('aria-pressed', 'true');
  await screenshot(page, 'written-desktop');
  await page.goto('/learn/c');
  await page.locator('a[href*="/test/"]').first().click();
  await expect(page.locator('.learning-code')).toBeVisible();
  await page.getByRole('button', { name: '정답 보기', exact: true }).click();
  const expected = await page.locator('.learning-solution pre').innerText();
  await page.getByRole('textbox', { name: '출력 결과', exact: true }).fill(expected);
  await page.getByRole('button', { name: '답안 확인', exact: true }).click();
  await expect(page.locator('.learning-feedback.success[role=status]')).toContainText('정답입니다.');
  await screenshot(page, 'code-lab-desktop');
  await page.goto('/library');
  await page.getByRole('textbox', { name: '자료 이름 검색' }).fill('SQL');
  assert.ok(await page.locator('.library-file').count() > 0);
  await screenshot(page, 'library-desktop');
  const download = await student.request.get('/api/downloads/SQL_Quiz2_Questions.docx');
  assert.equal(download.status(), 200);
  assert.ok(download.headers()['content-disposition'].includes("filename*=UTF-8''"));
  assert.ok((await download.body()).byteLength > 1000);

  for (const route of ['/', '/courses/practical', '/curriculum', '/library', '/lectures', '/quizzes']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await screenshot(page, `mobile-${route.replaceAll('/', '-').replace(/^-|-$/g, '') || 'dashboard'}`);
  }
  await page.goto('/');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await expect(page.locator('.sidebar')).toHaveClass(/is-open/);
  await page.getByRole('link', { name: '필기 학습' }).click();
  await expect(page.locator('h1')).toContainText('필기');

  await row.getByRole('button', { name: '테스트학생 학생 이용 중지', exact: true }).click();
  await row.getByRole('button', { name: '테스트학생 학생 이용 중지 확인', exact: true }).click();
  await expect(row).toContainText('이용 중지');
  await page.goto('/');
  await expect(page).toHaveURL(`${baseURL}/login`);
  await screenshot(page, 'login-mobile');
  assert.equal((await student.request.get('/api/progress')).status(), 401);
  await teacher.request.post('/api/auth/logout', { headers: { Origin: baseURL } });
  await login(admin, process.env.ADMIN_USERNAME, process.env.ADMIN_PASSWORD);
  await expect(admin.locator('.profile-name')).toContainText(process.env.ADMIN_NAME);
  for (const width of [320, 768, 1024, 1920]) {
    await admin.setViewportSize({ width, height: 1000 });
    await screenshot(admin, `dashboard-${width}`);
  }
  await teacher.request.post('/api/auth/logout', { headers: { Origin: baseURL } });
  assert.deepEqual(errors, [], 'browser errors');
  console.log('PASS: guest protection, signup, pending login, approval, login, admin guard, session cookie, search, progress, code answers, authenticated download, mobile layouts, blocking.');
} finally {
  if (browser) await browser.close();
  await pool.query('DELETE FROM eip.users WHERE id=ANY($1::uuid[])', [testIds]);
  const keys = [adminEmail,studentEmail].flatMap(email => ['login','register'].map(action => digestToken(`${action}:email:${email}`)));
  await pool.query('DELETE FROM eip.auth_throttle WHERE bucket_key=ANY($1::text[])', [keys]);
  await pool.end();
  console.log('Temporary browser test accounts removed.');
}
