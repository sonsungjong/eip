import fs from 'node:fs/promises';
import path from 'node:path';
import { FolderOpen } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import LibraryList from '@/components/LibraryList';
import './library.css';

export const dynamic = 'force-dynamic';

const formats = new Set(['docx', 'pptx', 'hwpx', 'txt', 'pdf']);

async function getDownloadFiles() {
  const directory = path.join(process.cwd(), 'downloads');
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const files = await Promise.all(entries.filter((entry) => entry.isFile() && !entry.isSymbolicLink() && !entry.name.startsWith('.') && formats.has(path.extname(entry.name).slice(1).toLowerCase())).map(async (entry) => {
    try {
      const info = await fs.lstat(path.join(directory, entry.name));
      if (!info.isFile() || info.isSymbolicLink()) return null;
      return { name: entry.name, format: path.extname(entry.name).slice(1).toLowerCase(), size: info.size };
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }));
  return files.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
}

export default async function LibraryPage() {
  const user = await requireUser();
  const files = await getDownloadFiles();
  return (
    <PortalShell user={user} title="자료실">
      <div className="library-page">
        <div className="library-heading"><div><p className="eyebrow">RESOURCE LIBRARY</p><h1 className="page-heading">수업 자료실</h1><p className="muted">강의 자료와 연습문제를 한곳에서 만나보세요.</p></div><span className="library-total"><FolderOpen size={18} /> {files.length}개 자료</span></div>
        <LibraryList files={files} />
      </div>
    </PortalShell>
  );
}

