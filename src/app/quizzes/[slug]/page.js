import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import { getResourceContent } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import '../../learn/learning.css';

export default async function QuizDetail({ params }) {
  const user = await requireUser();
  const { slug } = await params;
  const content = await getResourceContent('quiz', slug);
  if (!content) notFound();
  return (
    <PortalShell user={user} title="문제풀이">
      <div className="learning-reader">
        <div className="reader-topbar"><Link className="learning-back" href="/quizzes"><ArrowLeft size={16} /> 문제집 목록</Link><span className="badge"><ClipboardCheck size={14} /> 실기 문제풀이</span></div>
        <article className="article-content learning-article">
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]}>{content}</ReactMarkdown>
        </article>
      </div>
    </PortalShell>
  );
}
