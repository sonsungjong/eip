import { GraduationCap, Layers3 } from 'lucide-react';
import ExamFacts from '@/components/ExamFacts';

export default function CourseBanner({ track }) {
  return <div className={`track-banner ${track.id}`}>
    <div>
      <span className="eyebrow">2027 · {track.englishTitle} COURSE · {track.examType}</span>
      <h1>정보처리기사 {track.title}</h1>
      <p>{track.subtitle}</p>
      <ExamFacts track={track} />
      <div className="track-meta"><span><Layers3 size={16} />{track.chapters ? `${track.chapters.length}개 챕터` : `${track.sessionCount}개 차시`} · {track.scheduledHours}시간 수업</span><span><GraduationCap size={17} />담당 강사</span></div>
    </div>
    <img src={track.coverImage} alt={track.coverAlt} />
  </div>;
}
