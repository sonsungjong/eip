'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TextbookInfo from '@/components/TextbookInfo';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  LoaderCircle,
} from 'lucide-react';

export default function CourseOutline({ track, progress }) {
  const [tab, setTab] = useState('curriculum');
  const [completed, setCompleted] = useState(
    () => new Set(progress.filter((item) => item.completed).map((item) => item.resourceId)),
  );
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const saveInFlight = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const reveal = () => {
      const id = window.location.hash.slice(1);
      const target = document.getElementById(id);
      if (target?.tagName === 'DETAILS') target.open = true;
    };
    reveal();
    window.addEventListener('hashchange', reveal);
    return () => window.removeEventListener('hashchange', reveal);
  }, [tab]);

  async function toggle(id) {
    if (busy || saveInFlight.current) return;

    saveInFlight.current = true;
    setBusy(id);
    setError('');

    try {
      const response = await fetch('/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId: id, completed: !completed.has(id) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setCompleted((current) => {
        const next = new Set(current);
        if (data.item.completed) next.add(id);
        else next.delete(id);
        return next;
      });
      router.refresh();
    } catch (err) {
      setError(err.message || '진도를 저장하지 못했습니다.');
    } finally {
      saveInFlight.current = false;
      setBusy(null);
    }
  }

  const done = track.sessions.filter((session) => completed.has(session.id)).length;
  const completionPercentage = (done / track.sessionCount) * 100;

  return (
    <div className="course-detail-grid">
      <section>
        <div className="content-tabs" role="group" aria-label="과정 보기">
          <button
            type="button"
            aria-pressed={tab === 'curriculum'}
            className={tab === 'curriculum' ? 'active' : ''}
            onClick={() => setTab('curriculum')}
          >
            차시별 커리큘럼<span>{track.sessionCount}</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === 'materials'}
            className={tab === 'materials' ? 'active' : ''}
            onClick={() => setTab('materials')}
          >
            과목별 학습자료
          </button>
        </div>

        {error && <p role="alert" className="form-message error">{error}</p>}

        {tab === 'curriculum' ? (
          <div className="session-list">
            {track.sessions.map((session) => (
              <details className="session-item" id={session.id} key={session.id}>
                <summary>
                  <span className={`session-number ${completed.has(session.id) ? 'completed' : ''}`}>
                    {completed.has(session.id) ? <Check size={19} /> : String(session.day).padStart(2, '0')}
                  </span>
                  <span className="session-title">
                    <small>{session.day}일차</small>
                    <strong>{session.title}</strong>
                  </span>
                  <span className="session-time"><Clock3 size={14} />{session.hours}시간</span>
                  <ChevronDown className="session-chevron" size={18} />
                </summary>

                <div className="session-content">
                  <ul>
                    {session.topics.map((topic) => <li key={topic}>{topic}</li>)}
                  </ul>
                  <div className="session-resources">
                    {session.resources.map((resource) => (
                      <Link key={resource.id} href={resource.href}>
                        <FileText size={15} />
                        {resource.title}
                        <ArrowUpRight size={14} />
                      </Link>
                    ))}
                  </div>

                  {session.available ? (
                    <button
                      type="button"
                      disabled={busy !== null}
                      className={`btn ${completed.has(session.id) ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => toggle(session.id)}
                    >
                      {busy === session.id ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}
                      {' '}{completed.has(session.id) ? '학습 완료 취소' : '차시 학습 완료'}
                    </button>
                  ) : (
                    <span className="badge">학습자료 준비 중</span>
                  )}
                </div>
              </details>
            ))}
          </div>
        ) : (
          <div className="track-sections">
            {track.sections.map((section) => (
              <section key={section.id}>
                <h3>{section.title}</h3>
                <p className="muted">{section.description}</p>
                {section.resources.length ? (
                  <div className="resource-list">
                    {section.resources.map((resource) => (
                      <Link href={resource.href} className="resource-row" key={resource.id}>
                        <FileText size={18} />
                        <strong>{resource.title}</strong>
                        <ArrowUpRight size={17} />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <span className="badge">자료 준비 중</span>
                )}
              </section>
            ))}
          </div>
        )}
      </section>

      <aside className="course-detail-aside">
        <div className="course-summary">
          <BookOpen size={24} />
          <h2>나의 {track.title} 학습</h2>
          <p>한 차시씩, 나의 속도로 완성해요.</p>
          <div className="summary-progress">
            <strong>{done}<span> / {track.sessionCount} 차시</span></strong>
            <span>{Math.round(completionPercentage)}%</span>
          </div>
          <div className="progress-track"><span style={{ width: `${completionPercentage}%` }} /></div>
          <dl>
            <div><dt>시험 문항</dt><dd>{track.examQuestionCount}문항</dd></div>
            <div><dt>시험 시간</dt><dd>{track.examDuration}</dd></div>
            <div><dt>수업 담당</dt><dd>담당 강사</dd></div>
            <div><dt>수업</dt><dd>주말 · 회당 4시간</dd></div>
            <div><dt>학습자료</dt><dd>{track.available ? '열람 가능' : '등록 예정'}</dd></div>
          </dl>
        </div>
        <TextbookInfo textbook={track.textbook} />
        <div className="schedule-note">
          <strong>수업 일정 안내</strong>
          <p>{track.scheduleNote}</p>
        </div>
      </aside>
    </div>
  );
}
