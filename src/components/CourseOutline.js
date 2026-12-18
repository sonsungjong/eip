'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TextbookInfo from '@/components/TextbookInfo';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  Download,
  FileText,
  LoaderCircle,
  Presentation,
} from 'lucide-react';

function ResourceLink({ resource, className, children, chapter = false }) {
  if (resource.type === 'download') {
    return (
      <a className={className} href={resource.href} download={resource.filename} title={`${resource.filename} 다운로드`}>
        {children}
        <span className="course-download">{resource.filename.split('.').at(-1).toUpperCase()} <Download size={16} aria-hidden="true" /></span>
      </a>
    );
  }
  return (
    <Link className={className} href={resource.href}>
      {children}
      {chapter ? <ChevronRight size={18} /> : <ArrowUpRight size={16} />}
    </Link>
  );
}

function ChapterList({ chapters, completed, busy, toggle }) {
  return (
    <ol className="chapter-list" start={0} aria-label="필기 챕터">
      {chapters.map((chapter) => {
        const { id, number, title, href } = chapter;
        const done = completed.has(id);
        const label = <><span className="chapter-number">{number}</span> <strong>{title}</strong></>;
        const action = done ? '학습 완료 취소' : '학습 완료';
        return (
          <li key={id} id={id} className={href ? 'chapter-row available' : 'chapter-row'}>
            {href ? (
              <>
                <ResourceLink chapter className="chapter-name" resource={chapter}>{label}</ResourceLink>
                <button
                  type="button"
                  className="chapter-check"
                  title={action}
                  aria-label={`${title} ${action}`}
                  aria-pressed={done}
                  disabled={busy !== null}
                  onClick={() => toggle(id)}
                >
                  {busy === id ? <LoaderCircle className="spin" size={18} /> :
                    done ? <CheckCircle2 size={19} /> : <Circle size={19} />}
                </button>
              </>
            ) : (
              <>
                <span className="chapter-name">{label}</span>
                <span className="chapter-pending">준비 중</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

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

  const units = track.chapters ?? track.sessions;
  const done = units.filter((unit) => completed.has(unit.id)).length;
  const completionPercentage = (done / units.length) * 100;

  return (
    <div className={track.chapters ? 'course-detail-grid written-outline' : 'course-detail-grid'}>
      <section>
        <div className="content-tabs" role="group" aria-label="과정 보기">
          <button
            type="button"
            aria-pressed={tab === 'curriculum'}
            className={tab === 'curriculum' ? 'active' : ''}
            onClick={() => setTab('curriculum')}
          >
            {track.chapters ? '커리큘럼' : <>차시별 커리큘럼<span>{track.sessionCount}</span></>}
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

        {tab === 'curriculum' && track.chapters && (
          <ChapterList chapters={track.chapters} completed={completed} busy={busy} toggle={toggle} />
        )}
        {tab === 'curriculum' && !track.chapters && (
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
                      <ResourceLink key={resource.id} resource={resource}>
                        {resource.type === 'download' ? <Presentation size={15} /> : <FileText size={15} />}
                        {resource.title}
                      </ResourceLink>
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
        )}
        {tab === 'materials' && (
          <div className="track-sections">
            {track.sections.map((section) => (
              <section key={section.id}>
                <h3>{section.title}</h3>
                <p className="muted">{section.description}</p>
                {section.resources.length ? (
                  <div className="resource-list">
                    {section.resources.map((resource) => (
                      <ResourceLink resource={resource} className="resource-row" key={resource.id}>
                        {resource.type === 'download' ? <Presentation size={18} /> : <FileText size={18} />}
                        <strong>{resource.title}</strong>
                      </ResourceLink>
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
          <p>{track.chapters ? '챕터별 학습 진도' : '한 차시씩, 나의 속도로 완성해요.'}</p>
          <div className="summary-progress">
            <strong>{done}<span> / {units.length} {track.chapters ? '챕터' : '차시'}</span></strong>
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
