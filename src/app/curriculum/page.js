import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Clock3 } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { tracks, curriculumSource } from '@/lib/curriculum';
import PortalShell from '@/components/PortalShell';
import ExamSchedule from '@/components/ExamSchedule';

export const metadata={title:'커리큘럼'};
export default async function CurriculumPage() {
  const user=await requireUser();
  return <PortalShell user={user}><div className="page-heading"><span className="eyebrow">LEARNING ROADMAP</span><h1>하나의 목표, 두 가지 과정.</h1><p>2027 정보처리기사 필기·실기 커리큘럼</p></div><ExamSchedule/><div className="curriculum-intro"><CalendarDays size={23}/><strong>토요일 · 일요일</strong><span>주 2회 수업</span><Clock3 size={20}/><strong>회당 4시간</strong><span>수강생 수준에 따라 진도 조정</span></div><div className="roadmap-grid">{tracks.map(track=><section key={track.id} className="roadmap-column"><div className="section-heading"><div><span className="eyebrow">{track.englishTitle}</span><h2>정보처리기사 {track.title}</h2></div><span className="badge">{track.sessionCount}차시 · {track.scheduledHours}시간</span></div><ol className="roadmap-list">{track.sessions.map(s=><li key={s.id}><span>{String(s.day).padStart(2,'0')}</span><div><strong>{s.title}</strong><p>{s.topics.join(' · ')}</p></div></li>)}</ol><Link className="btn btn-secondary" href={`/courses/${track.id}`}>{track.title} 과정 살펴보기<ArrowUpRight size={16}/></Link><p className="schedule-footnote">{track.scheduleNote}</p></section>)}</div><section className="learning-points"><h2>이해를 바탕으로 완성하는 학습</h2><div>{curriculumSource.learningPoints.map(p=><div key={p.title}><h3>{p.title}</h3><p>{p.description}</p></div>)}</div></section></PortalShell>;
}
