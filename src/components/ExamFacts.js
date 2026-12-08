import { Clock3, FileText } from 'lucide-react';

export default function ExamFacts({ track }) {
  return <div className="exam-facts" aria-label={`${track.title} 시험 정보`}>
    <span className="exam-facts-label">시험 안내</span>
    <span><FileText size={14} /><strong>{track.examQuestionCount}문항</strong></span>
    <span><Clock3 size={14} /><strong>{track.examDuration}</strong></span>
  </div>;
}
