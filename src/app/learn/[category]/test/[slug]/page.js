import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getTestVariants, getResourceImage, getCategoryTitle, isPracticeCategory } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import TestRunner from '@/components/TestRunner';
import answers from '@/lib/answers.json';
import '../../../learning.css';

export default async function TestDetail({ params }) {
  const user = await requireUser();
  const { category, slug } = await params;
  if (!isPracticeCategory(category)) notFound();
  const variants = await getTestVariants(category, slug);
  if (variants.length === 0) notFound();
  const selectedAnswers = Object.fromEntries(variants.map((variant) => [variant.filename, answers[variant.filename] || '']));
  return (
    <PortalShell user={user} title={`${getCategoryTitle(category)} 코드 연습`}>
      <div className="learning-page learning-lab-page">
        <Link className="learning-back" href={`/learn/${category}`}><ArrowLeft size={16} /> {getCategoryTitle(category)} 문제 목록</Link>
        <TestRunner baseId={slug} category={category} variants={variants} answers={selectedAnswers} problemImage={getResourceImage(category, slug)} />
      </div>
    </PortalShell>
  );
}
