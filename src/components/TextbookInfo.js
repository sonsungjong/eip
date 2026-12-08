import { BookOpen } from 'lucide-react';

export default function TextbookInfo({ textbook, compact = false }) {
  if (!textbook) return null;
  return <div className={`textbook-info ${compact ? 'textbook-compact' : 'textbook-detail'}`}>
    {textbook.cover ? <img className="textbook-cover" src={textbook.cover} alt={`${textbook.title} 교재 표지`} width={400} height={485} loading="lazy" /> : <span className="textbook-placeholder" aria-hidden="true"><BookOpen size={compact ? 21 : 28} /></span>}
    <div className="textbook-copy"><span className="textbook-label">학습 교재</span><strong>{textbook.title}</strong><span className={`textbook-status ${textbook.cover ? '' : 'is-pending'}`}>{textbook.status}</span></div>
  </div>;
}
