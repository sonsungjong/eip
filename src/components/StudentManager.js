'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Ban, Check, CheckCircle2, Clock3, LoaderCircle, RefreshCw, Search, ShieldCheck, UserRound, Users, X } from 'lucide-react';

const statuses = {
  pending: { label: '승인 대기', icon: Clock3 },
  active: { label: '이용 중', icon: CheckCircle2 },
  blocked: { label: '이용 중지', icon: Ban },
};
const dateFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Seoul' });

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : dateFormat.format(date);
}

function StatusBadge({ status }) {
  const { label, icon: Icon } = statuses[status] || statuses.pending;
  return <span className={`student-status status-${status}`}><Icon size={13} />{label}</span>;
}

export default function StudentManager() {
  const [students, setStudents] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updating, setUpdating] = useState('');
  const [confirmId, setConfirmId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadStudents() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/admin/students', { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || '학생 목록을 불러오지 못했습니다.');
        setStudents(data.students || []);
      } catch (failure) {
        if (failure.name !== 'AbortError') setError(failure.message || '학생 목록을 불러오지 못했습니다.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadStudents();
    return () => controller.abort();
  }, [revision]);

  const counts = useMemo(() => students.reduce((acc, student) => {
    acc.all += 1;
    if (student.status in acc) acc[student.status] += 1;
    return acc;
  }, { all: 0, pending: 0, active: 0, blocked: 0 }), [students]);

  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    const order = { pending: 0, active: 1, blocked: 2 };
    return students.filter(student => (filter === 'all' || student.status === filter)
      && (!term || `${student.name} ${student.email}`.toLocaleLowerCase().includes(term)))
      .sort((a, b) => order[a.status] - order[b.status] || new Date(b.created_at) - new Date(a.created_at));
  }, [students, filter, search]);

  async function updateStatus(student, status) {
    if (updating) return;
    setUpdating(student.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/students/${encodeURIComponent(student.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '이용 상태를 변경하지 못했습니다.');
      setStudents(current => current.map(item => item.id === student.id
        ? { ...item, ...data.user, approved_at: status === 'active' ? new Date().toISOString() : item.approved_at }
        : item));
      setNotice(status === 'active' ? `${student.name} 학생의 이용을 승인했습니다.` : `${student.name} 학생의 학습실 이용을 중지했습니다.`);
      setConfirmId('');
    } catch (failure) {
      setError(failure.message || '이용 상태를 변경하지 못했습니다.');
    } finally {
      setUpdating('');
    }
  }

  return <section className="student-manager" aria-label="학생 목록" aria-busy={loading}>
    <div className="student-metrics">
      <div><span><Users size={16} />전체 학생</span><strong>{loading && !students.length ? '-' : counts.all}<small>명</small></strong></div>
      <div><span><Clock3 size={16} />승인 대기</span><strong className={counts.pending ? 'pending-count' : ''}>{loading && !students.length ? '-' : counts.pending}<small>명</small></strong></div>
      <div><span><ShieldCheck size={16} />이용 중</span><strong>{loading && !students.length ? '-' : counts.active}<small>명</small></strong></div>
    </div>

    <div className="student-toolbar">
      <div className="student-filters" role="group" aria-label="이용 상태 필터">
        {[['all', '전체'], ['pending', '승인 대기'], ['active', '이용 중'], ['blocked', '이용 중지']].map(([key, label]) =>
          <button key={key} type="button" className={filter === key ? 'selected' : ''} aria-pressed={filter === key} onClick={() => { setFilter(key); setConfirmId(''); }}>
            {label}<span>{counts[key]}</span>
          </button>)}
      </div>
      <div className="student-search-actions">
        <div className="student-search"><Search size={16} aria-hidden="true" /><input aria-label="학생 이름 또는 이메일 검색" placeholder="이름 또는 이메일 검색" value={search} onChange={event => setSearch(event.target.value)} />{search && <button type="button" aria-label="검색어 지우기" title="검색어 지우기" onClick={() => setSearch('')}><X size={14} /></button>}</div>
        <button type="button" className="student-icon-button" title="학생 목록 새로고침" aria-label="학생 목록 새로고침" disabled={loading || Boolean(updating)} onClick={() => { setRevision(value => value + 1); setNotice(''); }}><RefreshCw size={18} className={loading ? 'admin-spin' : ''} /></button>
      </div>
    </div>

    {error && <div className="student-feedback feedback-error" role="alert"><AlertCircle size={17} /><span>{error}</span></div>}
    {notice && <div className="student-feedback feedback-success" role="status"><CheckCircle2 size={17} /><span>{notice}</span><button type="button" aria-label="알림 닫기" title="알림 닫기" onClick={() => setNotice('')}><X size={15} /></button></div>}

    {loading && !students.length ? <div className="student-empty" role="status"><LoaderCircle className="admin-spin" size={27} /><h2>학생 목록을 불러오는 중입니다.</h2></div>
      : !visible.length ? <div className="student-empty"><UserRound size={30} /><h2>{search ? '검색된 학생이 없습니다.' : filter === 'pending' ? '대기 중인 가입 신청이 없습니다.' : '등록된 학생이 없습니다.'}</h2>{search && <button type="button" onClick={() => { setSearch(''); setFilter('all'); }}>전체 학생 보기</button>}{error && <button type="button" onClick={() => setRevision(value => value + 1)}>다시 불러오기</button>}</div>
      : <><div className="student-table-scroll"><table className="student-table"><caption className="sr-only">가입 학생 이름, 이메일, 가입일, 승인일 및 이용 상태</caption><thead><tr><th scope="col">학생</th><th scope="col">이용 상태</th><th scope="col">가입일</th><th scope="col">승인일</th><th scope="col" className="student-actions-heading">관리</th></tr></thead><tbody>
        {visible.map(student => <tr key={student.id}>
          <td><div className="student-identity"><span className="student-avatar" aria-hidden="true">{student.name.slice(0, 1)}</span><div><strong>{student.name}</strong><span>{student.email}</span></div></div></td>
          <td><StatusBadge status={student.status} /></td>
          <td className="student-date">{formatDate(student.created_at)}</td><td className="student-date">{formatDate(student.approved_at)}</td>
          <td><div className="student-row-actions">
            {confirmId === student.id ? <div className="student-confirm"><span>이용을 중지할까요?</span><button type="button" className="student-confirm-block" aria-label={`${student.name} 학생 이용 중지 확인`} title="이용 중지 확인" disabled={Boolean(updating)} onClick={() => updateStatus(student, 'blocked')}>{updating === student.id ? <LoaderCircle className="admin-spin" size={16} /> : <Check size={16} />}</button><button type="button" className="student-icon-button" aria-label="이용 중지 취소" title="취소" disabled={Boolean(updating)} onClick={() => setConfirmId('')}><X size={16} /></button></div>
              : <>{student.status !== 'active' && <button type="button" className="student-approve" title={`${student.name} 학생 이용 승인`} disabled={Boolean(updating)} onClick={() => updateStatus(student, 'active')}>{updating === student.id ? <LoaderCircle className="admin-spin" size={15} /> : <ShieldCheck size={15} />}승인</button>}{student.status !== 'blocked' && <button type="button" className="student-icon-button student-block-button" aria-label={`${student.name} 학생 이용 중지`} title="이용 중지" disabled={Boolean(updating)} onClick={() => setConfirmId(student.id)}><Ban size={17} /></button>}</>}
          </div></td>
        </tr>)}
      </tbody></table></div><div className="student-list-footer"><span>검색 결과 <strong>{visible.length}</strong>명</span><span>이용 중지 시 로그인 세션이 해제됩니다.</span></div></>}
  </section>;
}
