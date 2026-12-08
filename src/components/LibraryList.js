'use client';

import { useState } from 'react';
import { Download, FileText, Presentation, Search, X, FolderOpen } from 'lucide-react';

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function LibraryList({ files }) {
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('all');
  const formats = [...new Set(files.map((file) => file.format))].sort();
  const visible = files.filter((file) => (format === 'all' || file.format === format) && file.name.normalize('NFKC').toLocaleLowerCase('ko').includes(search.normalize('NFKC').trim().toLocaleLowerCase('ko')));

  function resetFilters() {
    setSearch('');
    setFormat('all');
  }

  return (
    <div className="library-list">
      <div className="library-toolbar">
        <div className="library-search"><Search size={17} /><input aria-label="자료 이름 검색" placeholder="자료 이름으로 검색" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button type="button" aria-label="검색어 지우기" title="검색어 지우기" onClick={() => setSearch('')}><X size={16} /></button>}</div>
        <select aria-label="파일 형식" value={format} onChange={(event) => setFormat(event.target.value)}><option value="all">모든 파일 형식</option>{formats.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}</select>
      </div>
      <div className="library-results"><span>전체 자료</span><strong>{visible.length}</strong>{(search || format !== 'all') && <button className="btn btn-ghost" type="button" onClick={resetFilters}>필터 초기화</button>}</div>
      <div className="resource-list">
        {visible.map((file) => {
          const Icon = file.format === 'pptx' ? Presentation : FileText;
          return (
            <a className="resource-row library-file" href={`/api/downloads/${encodeURIComponent(file.name)}`} download={file.name} key={file.name}>
              <span className={`library-file-icon format-${file.format}`}><Icon size={21} /></span>
              <div className="library-file-name"><h2>{file.name.slice(0, -(file.format.length + 1))}</h2><p>{file.format.toUpperCase()}<span>{fileSize(file.size)}</span></p></div>
              <span className="library-download" title="자료 다운로드"><Download size={18} /><span className="library-download-label">다운로드</span></span>
            </a>
          );
        })}
        {visible.length === 0 && <div className="library-empty"><FolderOpen size={30} /><h2>{files.length === 0 ? '등록된 자료가 없습니다.' : '검색 결과가 없습니다.'}</h2><p className="muted">{files.length === 0 ? '새로운 수업 자료가 등록되면 이곳에 표시됩니다.' : '다른 검색어나 파일 형식을 선택해 보세요.'}</p>{files.length > 0 && <button className="btn btn-secondary" type="button" onClick={resetFilters}>전체 자료 보기</button>}</div>}
      </div>
    </div>
  );
}

