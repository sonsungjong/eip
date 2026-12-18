import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock3, FileText, FolderOpen, GraduationCap, Layers3, Play, Sparkles } from 'lucide-react';
import { tracks, practicalTrack, curriculumSource } from '@/lib/curriculum';
import TextbookInfo from '@/components/TextbookInfo';
import ExamFacts from '@/components/ExamFacts';
import ExamSchedule from '@/components/ExamSchedule';

export function CourseCard({ track, completed = 0 }) {
  const practical = track.id === 'practical';
  const unitCount = (track.chapters ?? track.sessions).length;
  const percent = Math.min(100, Math.round(completed / unitCount * 100));
  return <Link href={`/courses/${track.id}`} className={`course-card ${practical ? 'practical' : 'written'}`}>
    <div className="course-cover"><img src={track.coverImage} alt={track.coverAlt}/><span className="cover-badge"><span/>{track.examType} · {practical ? '지필 시험' : '컴퓨터 기반 시험'}</span><span className="cover-label">{track.englishTitle}</span></div>
    <div className="course-body"><div className="course-kicker">정보처리기사 자격증 과정</div><div className="course-title"><h3>정보처리기사 {track.title}</h3><span className="course-arrow"><ArrowUpRight size={21}/></span></div><p>{track.subtitle}</p><div className="course-meta"><span><Layers3 size={15}/>{practical ? `${unitCount}개 차시` : `${unitCount}개 챕터`}</span><span><Clock3 size={15}/>{practical ? '상세 계획 48시간' : '40시간'}</span><span><GraduationCap size={16}/>{curriculumSource.instructor}</span></div><ExamFacts track={track}/><TextbookInfo textbook={track.textbook} compact/><div className="course-progress"><div><span>{track.available ? '나의 학습 진도' : '커리큘럼 먼저 살펴보기'}</span><strong>{track.available ? `${percent}%` : '준비 중'}</strong></div><div className="progress-track"><span style={{width:`${percent}%`}}/></div></div><div className="course-cta">{track.title} 학습하기<ArrowRight size={17}/></div></div>
  </Link>;
}

export default function Dashboard({ progress = [] }) {
  const completed = new Set(progress.filter(p=>p.completed).map(p=>p.resourceId));
  const done = practicalTrack.sessions.filter(s=>completed.has(s.id)).length;
  const next = practicalTrack.sessions.find(s=>!completed.has(s.id)) || practicalTrack.sessions[0];
  return <>
    <section className="course-selection" aria-labelledby="course-choice-heading">
      <div className="section-heading"><h1 id="course-choice-heading">필기·실기 선택</h1><Link href="/curriculum" className="text-link">전체 커리큘럼<ArrowUpRight size={15}/></Link></div>
      <div className="course-grid">{tracks.map(track => (
        <CourseCard key={track.id} track={track} completed={(track.chapters ?? track.sessions).filter(unit => completed.has(unit.id)).length} />
      ))}</div>
    </section>
    <ExamSchedule/>
    <div className="dashboard-grid"><div className="dashboard-primary">
    <section className="quick-section"><div className="section-heading"><h2>학습 바로가기</h2></div><div className="quick-grid">{[{href:'/lectures',title:'핵심 이론 노트',sub:'12개 과목 강의자료',icon:FileText,color:'green'},{href:'/quizzes',title:'과목별 문제풀이',sub:'단답형·서술형 연습',icon:CheckCircle2,color:'blue'},{href:'/library',title:'수업 자료실',sub:'교재와 수업 파일',icon:FolderOpen,color:'peach'}].map(({href,title,sub,icon:Icon,color})=><Link key={href} href={href} className="quick-link"><span className={`metric-icon ${color}`}><Icon size={20}/></span><span><strong>{title}</strong><small>{sub}</small></span><ArrowUpRight size={16}/></Link>)}</div></section>
    <section className="learning-path"><div><span className="eyebrow">OUR LEARNING JOURNEY</span><h2>개념부터 실전까지, 하나의 흐름으로.</h2></div><div className="path-steps"><span><b>01</b> 개념 이해</span><ArrowRight size={16}/><span><b>02</b> 기출 연습</span><ArrowRight size={16}/><span><b>03</b> 실전 완성</span></div></section>
    </div><aside className="dashboard-rail"><section className="continue-panel"><div className="rail-eyebrow"><span className="status-dot"/>{done===12?'복습 이어가기':'이어서 학습하기'}</div><span className="tiny-label">PRACTICAL · {String(next.day).padStart(2,'0')}일차</span><h2>{next.title}</h2><p>{next.topics.slice(-2).join(', ')}</p><div className="continue-meta"><span><Clock3 size={14}/>4시간</span><span>담당 강사</span></div><Link href={`/courses/practical#${next.id}`} className="btn btn-primary">{done ? '이어서 학습' : '첫 학습 시작'}<Play size={15}/></Link></section>
    <section className="rail-section"><div className="section-heading"><h2>수업 안내</h2><span className="badge badge-green">2027 과정</span></div><div className="notice-item"><span className="notice-pin">안내</span><h3>우리의 새로운 학습실이 열렸어요.</h3><p>필기와 실기, 하나의 학습실에서 차근차근 준비합니다.</p><small>담당 강사</small></div><div className="class-schedule"><div><Clock3 size={17}/><strong>주말 집중 학습</strong></div><p>토요일 · 일요일<br/>회당 4시간, 주 2회</p><Link href="/curriculum" className="text-link">수업 계획 확인<ArrowRight size={14}/></Link></div></section>
    <div className="study-note"><Sparkles size={21}/><p>어제보다 하나 더 이해했다면,<br/><strong>오늘도 잘 쌓아가고 있어요.</strong></p><span>작은 이해가 모여, 큰 자신감으로.</span></div></aside></div>
  </>;
}
