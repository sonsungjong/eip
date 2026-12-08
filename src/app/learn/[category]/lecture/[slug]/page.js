import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { getResourceContent } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '../../../learning.css';

export default async function LectureDetail({ params }) {
  const user = await requireUser();
  const { category, slug } = await params;
  if (!['general', 'c', 'java', 'python', 'sql'].includes(category)) notFound();
  const content = await getResourceContent('lecture', slug);
  if (!content) notFound();
  return (
    <PortalShell user={user} title="강의 노트">
      <div className="learning-reader">
        <div className="reader-topbar"><Link className="learning-back" href="/lectures"><ArrowLeft size={16} /> 강의 노트 목록</Link><span className="badge"><BookOpen size={14} /> 실기 개념 정리</span></div>
        <article className="article-content learning-article"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></article>
      </div>
    </PortalShell>
  );
}
