import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Code2 } from 'lucide-react';
import { getTests, getCategoryTitle, isPracticeCategory } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import '../learning.css';

export default async function PracticeList({ params }) {
  const user = await requireUser();
  const { category } = await params;
  if (!isPracticeCategory(category)) notFound();
  const tests = await getTests(category);
  const title = getCategoryTitle(category);
  return (
    <PortalShell user={user} title={`${title} 코드 연습`}>
      <div className="learning-page">
        <Link className="learning-back" href="/courses/practical"><ArrowLeft size={16} /> 실기 학습으로</Link>
        <div className="learning-heading">
          <div><p className="eyebrow">PRACTICAL / CODE LAB</p><h1 className="page-heading">{title} 코드 연습</h1><p className="muted">코드의 흐름을 읽고, 실행 결과를 직접 작성해 보세요.</p></div>
          <span className="learning-count"><Code2 size={18} /> {tests.length}개 문제</span>
        </div>
        <div className="resource-list">
          {tests.map((test, index) => (
            <Link key={test.slug} href={`/learn/${category}/test/${test.slug}`} className="resource-row">
              <span className="resource-number">{String(index + 1).padStart(2, '0')}</span>
              <div className="learning-row-copy"><h2>{test.title}</h2><p>{title} · {test.files.length}개 {category === 'sql' ? '예제' : '연습 단계'}</p></div>
              <ArrowUpRight className="learning-row-arrow" size={20} />
            </Link>
          ))}
          {tests.length === 0 && <div className="empty-state">아직 등록된 코드 문제가 없습니다.</div>}
        </div>
      </div>
    </PortalShell>
  );
}
