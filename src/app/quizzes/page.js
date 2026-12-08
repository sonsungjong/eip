import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, ClipboardCheck } from 'lucide-react';
import { getQuizzes } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import '../learn/learning.css';

export default async function QuizList() {
  const user = await requireUser();
  const quizzes = await getQuizzes();
  return (
    <PortalShell user={user} title="과목별 문제풀이">
      <div className="learning-page">
        <Link className="learning-back" href="/courses/practical"><ArrowLeft size={16} /> 실기 학습으로</Link>
        <div className="learning-heading">
          <div><p className="eyebrow">PRACTICAL / REVIEW</p><h1 className="page-heading">과목별 문제풀이</h1><p className="muted">단답형과 서술형 문제로 배운 내용을 확인해 보세요.</p></div>
          <span className="learning-count"><ClipboardCheck size={18} /> {quizzes.length}개 문제집</span>
        </div>
        <div className="resource-list">
          {quizzes.map((quiz, index) => (
            <Link key={quiz.slug} href={`/quizzes/${encodeURIComponent(quiz.slug)}`} className="resource-row">
              <span className="resource-number">{String(index + 1).padStart(2, '0')}</span>
              <div className="learning-row-copy"><h2>{quiz.title.replace(/^\d+\s*/, '').replace(' - 문제풀이', '')}</h2><p>단답형 · 서술형</p></div>
              <ArrowUpRight className="learning-row-arrow" size={20} />
            </Link>
          ))}
          {quizzes.length === 0 && <div className="empty-state">아직 등록된 문제집이 없습니다.</div>}
        </div>
      </div>
    </PortalShell>
  );
}
