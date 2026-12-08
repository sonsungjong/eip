import { ArrowUpRight, CalendarDays, CheckCircle2, ClipboardList } from 'lucide-react';
import { examSchedule2027 } from '@/lib/exam-schedule';

function dateLabel(value) {
  return value.slice(5).replace('-', '.');
}

function weekday(value) {
  return new Intl.DateTimeFormat('ko-KR', { weekday: 'short', timeZone: 'Asia/Seoul' }).format(new Date(`${value}T12:00:00+09:00`));
}

export default function ExamSchedule() {
  const schedule = examSchedule2027;
  return <section className="exam-schedule" aria-label={schedule.title}>
    <div className="section-heading"><h2><CalendarDays size={18} />2027년 1회 시험 일정</h2><a className="text-link" href={schedule.sourceUrl} target="_blank" rel="noopener noreferrer">큐넷 공고<ArrowUpRight size={14} /></a></div>
    <ol className="exam-schedule-grid">{schedule.events.map((event, index) => {
      const Icon = event.type === 'registration' ? ClipboardList : event.type === 'result' ? CheckCircle2 : CalendarDays;
      return <li key={event.id} className={`schedule-event schedule-${event.type}`}>
        <div className="schedule-event-label"><span>{String(index+1).padStart(2,'0')}</span><Icon size={14} /><h3>{event.label}</h3></div>
        <div className="schedule-event-date"><time dateTime={event.start}>{dateLabel(event.start)}</time>{event.end && <><span>~</span><time dateTime={event.end}>{dateLabel(event.end)}</time></>}</div>
        <p>{event.end ? `${weekday(event.start)}요일 ~ ${weekday(event.end)}요일` : `${weekday(event.start)}요일`}{event.id === 'practical-exam' && ' · 필답형'}</p>
      </li>;
    })}</ol>
    <p className="exam-schedule-note">{schedule.note}</p>
  </section>;
}
