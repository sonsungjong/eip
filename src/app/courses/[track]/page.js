import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireUser, getUserProgress } from '@/lib/auth';
import { getTrack } from '@/lib/curriculum';
import { getWrittenCourse } from '@/lib/written';
import PortalShell from '@/components/PortalShell';
import CourseOutline from '@/components/CourseOutline';
import CourseBanner from '@/components/CourseBanner';
import '../chapters.css';

export default async function CoursePage({ params }) {
  const user = await requireUser();
  const { track: id } = await params;
  const track = id === 'written' ? getWrittenCourse() : getTrack(id);
  if (!track) notFound();
  const progress = await getUserProgress(user.id);
  return <PortalShell user={user}><Link href="/" className="back-link"><ArrowLeft size={16}/>내 학습 과정</Link><CourseBanner track={track}/><CourseOutline track={track} progress={progress}/></PortalShell>;
}
