import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, FileText } from 'lucide-react';
import { getLectures } from '@/lib/resources';
import { requireUser } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import '../learn/learning.css';

export default async function LectureList() {
  const user = await requireUser();
  const lectures = await getLectures();
  return (
    <PortalShell user={user} title="강의 노트">
      <div className="learning-page">
        <Link className="learning-back" href="/courses/practical"><ArrowLeft size={16} /> 실기 학습으로</Link>
        <div className="learning-heading">
          <div><p className="eyebrow">PRACTICAL / LECTURE NOTES</p><h1 className="page-heading">강의 노트</h1><p className="muted">과목별 핵심 개념과 예제를 차근차근 정리해 보세요.</p></div>
          <span className="learning-count"><BookOpen size={18} /> {lectures.length}개 과목</span>
        </div>
        <div className="resource-list">
          {lectures.map((lecture, index) => (
            <Link key={lecture.slug} href={`/learn/${lecture.category}/lecture/${encodeURIComponent(lecture.slug)}`} className="resource-row">
              <span className="resource-number">{String(index + 1).padStart(2, '0')}</span>
              <div className="learning-row-copy"><h2>{lecture.title.replace(/^\d+\s*/, '')}</h2><p><FileText size={13} /> 개념 정리</p></div>
              <ArrowUpRight className="learning-row-arrow" size={20} />
            </Link>
          ))}
          {lectures.length === 0 && <div className="empty-state">아직 등록된 강의 노트가 없습니다.</div>}
        </div>
      </div>
    </PortalShell>
  );
}
