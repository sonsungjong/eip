import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Clock3, GraduationCap, Layers3 } from 'lucide-react';
import { requireUser, getUserProgress } from '@/lib/auth';
import { getTrack } from '@/lib/curriculum';
import PortalShell from '@/components/PortalShell';
import CourseOutline from '@/components/CourseOutline';

export default async function CoursePage({ params }) {
  const user = await requireUser();
  const { track: id } = await params;
  const track = getTrack(id);
  if (!track) notFound();
  const progress = await getUserProgress(user.id);
  return <PortalShell user={user}><Link href="/" className="back-link"><ArrowLeft size={16}/>내 학습 과정</Link><div className={`track-banner ${id}`}><div><span className="eyebrow">2027 · {track.englishTitle} COURSE</span><h1>정보처리기사 {track.title}</h1><p>{track.subtitle}</p><div className="track-meta"><span><Layers3 size={16}/>{track.sessionCount}개 차시</span><span><Clock3 size={16}/>{track.scheduledHours}시간 상세 계획</span><span><GraduationCap size={17}/>손성종 선생님</span></div></div><img src={`/images/${id==='written'?'written-library':'practical-workspace'}.jpg`} alt={id==='written'?'도서관 서가':'함께하는 컴퓨터 학습'}/></div><CourseOutline track={track} progress={progress}/></PortalShell>;
}
