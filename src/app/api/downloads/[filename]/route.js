import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { apiUser, apiError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const contentTypes = {
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.hwpx': 'application/hwp+zip',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

function notFound() {
  return Response.json({ error: '자료를 찾을 수 없습니다.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
}

function validFilename(filename) {
  return typeof filename === 'string' && filename.length > 0 && filename.length < 240
    && !filename.startsWith('.') && !filename.includes('..')
    && !/[\\/\x00-\x1f\x7f<>:"|?*]/.test(filename) && path.basename(filename) === filename;
}

function encodedFilename(filename) {
  return encodeURIComponent(filename).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

export async function GET(request, { params }) {
  let handle;
  try {
    await apiUser();
    const { filename } = await params;
    if (!validFilename(filename)) return notFound();
    const extension = path.extname(filename).toLowerCase();
    if (!Object.hasOwn(contentTypes, extension)) return notFound();
    const directory = path.join(process.cwd(), 'downloads');
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const entry = entries.find((candidate) => candidate.name === filename && candidate.isFile() && !candidate.isSymbolicLink());
    if (!entry) return notFound();
    const filePath = path.join(directory, entry.name);
    const info = await fs.lstat(filePath);
    if (!info.isFile() || info.isSymbolicLink()) return notFound();
    const [resolvedDirectory, resolvedFile] = await Promise.all([fs.realpath(directory), fs.realpath(filePath)]);
    if (path.dirname(resolvedFile) !== resolvedDirectory) return notFound();
    handle = await fs.open(filePath, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
    const openedInfo = await handle.stat();
    if (!openedInfo.isFile() || openedInfo.dev !== info.dev || openedInfo.ino !== info.ino) return notFound();
    const data = await handle.readFile();
    return new Response(data, {
      headers: {
        'Content-Type': contentTypes[extension],
        'Content-Length': String(data.byteLength),
        'Content-Disposition': `attachment; filename="resource${extension}"; filename*=UTF-8''${encodedFilename(filename)}`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) return notFound();
    return apiError(error);
  } finally {
    if (handle) await handle.close();
  }
}

