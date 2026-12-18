import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen } from 'lucide-react';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { requireUser } from '@/lib/auth';
import { getWrittenChapter } from '@/lib/written';
import PortalShell from '@/components/PortalShell';
import LearningArticle from '@/components/LearningArticle';
import '../../../learn/learning.css';
import '../../chapters.css';

export default async function WrittenChapterPage({ params }) {
  const user = await requireUser();
  const { chapter: number } = await params;
  const chapter = getWrittenChapter(number);
  if (!chapter) notFound();
  const back = `/courses/written#${chapter.id}`;

  return (
    <PortalShell user={user} title="필기 학습">
      <div className="learning-reader written-reader">
        <div className="reader-topbar">
          <Link className="learning-back" href={back}><ArrowLeft size={16} /> 커리큘럼</Link>
          <span className="badge"><BookOpen size={14} /> 필기 · {chapter.number} {chapter.title}</span>
        </div>
        <LearningArticle rehypePlugins={[rehypeRaw, rehypeSanitize]}>{chapter.content}</LearningArticle>
        <Link className="learning-back" href={back}><ArrowLeft size={16} /> 커리큘럼</Link>
      </div>
    </PortalShell>
  );
}
