const lecture = (number, title) => ({
  id: `lecture-${number}`,
  type: 'lecture',
  title,
  href: `/learn/general/lecture/${encodeURIComponent(`${number} ${title}.md`)}`,
});

const practice = (language, title) => ({
  id: `practice-${language}`,
  type: 'practice',
  title,
  href: `/learn/${language}`,
});

const orientationFile = '2027년 정보처리기사 OT.pptx';
const orientation = {
  id: 'orientation',
  title: 'OT',
  type: 'download',
  filename: orientationFile,
  href: `/api/downloads/${encodeURIComponent(orientationFile)}`,
};

const lectures = {
  requirements: lecture('01', '요구사항 확인'),
  database: lecture('02', '데이터 입출력 구현'),
  integration: lecture('03', '통합 구현'),
  server: lecture('04', '서버 프로그램 구현'),
  interfaces: lecture('05', '인터페이스 구현'),
  screen: lecture('06', '화면 설계'),
  testing: lecture('07', '애플리케이션 테스트 관리'),
  sql: lecture('08', 'SQL 응용'),
  security: lecture('09', '소프트웨어 개발 보안 구축'),
  programming: lecture('10', '프로그래밍 언어 활용'),
  fundamentals: lecture('11', '응용 SW 기초 기술 활용'),
  packaging: lecture('12', '제품 소프트웨어 패키징'),
};

const exercises = {
  c: practice('c', 'C언어 기출 연습'),
  java: practice('java', 'Java 기출 연습'),
  python: practice('python', 'Python 기출 연습'),
  sql: practice('sql', 'SQL 실습'),
};

const session = (track, day, title, topics, resources = []) => ({
  id: `${track}-${String(day).padStart(2, '0')}`,
  day,
  title,
  hours: 4,
  topics,
  available: resources.length > 0,
  resources,
});

export const curriculumSource = {
  title: '2027 정보처리기사 자격증 취득 과정',
  instructor: '담당 강사',
  academicYear: 2027,
  days: ['토요일', '일요일'],
  sessionsPerWeek: 2,
  hoursPerSession: 4,
  learningPoints: [
    { title: '소프트웨어 공학', description: '실무 경험을 바탕으로 이론을 해석하는 이해 중심 학습' },
    { title: '프로그래밍 언어', description: '문법의 등장 이유와 알고리즘을 해석하는 능력 학습' },
    { title: '데이터베이스', description: '데이터베이스 설계 원리와 SQL 활용 능력 학습' },
    { title: '시험 대비', description: '출제 특성과 실무 흐름을 반영한 문제 풀이' },
  ],
};

// Chapter numbers are stable links and progress keys, independent of the class schedule.
const writtenChapters = [
  ['00', orientation.title, 'software', orientation],
  ['01', '요구사항 확인', 'software'],
  ['02', '화면 설계', 'software'],
  ['03', '애플리케이션 설계', 'software'],
  ['04', '인터페이스 설계', 'software'],
  ['05', '통합 구현', 'software'],
  ['06', '패키징', 'software'],
  ['07', '테스트 관리', 'software'],
  ['08', '인터페이스 구현', 'software'],
  ['09', 'SQL 응용', 'database'],
  ['10', 'SQL 활용', 'database'],
  ['11', '논리 설계', 'database'],
  ['12', '물리 설계', 'database'],
  ['13', '서버 구현', 'programming'],
  ['14', '프로그래밍 언어 활용', 'programming'],
  ['15', '응용 기술 활용', 'programming'],
  ['16', '개발방법론', 'systems'],
  ['17', '정보시스템 구축 관리', 'systems'],
  ['18', '소프트웨어 보안', 'systems'],
  ['19', '시스템 보안', 'systems'],
  ['20', '2026년 기출 풀이 및 해설', 'past-exams'],
  ['21', '2025년 기출 풀이 및 해설', 'past-exams'],
  ['22', '2024년 기출 풀이 및 해설', 'past-exams'],
  ['23', '2023년 기출 풀이 및 해설', 'past-exams'],
  ['24', '전체 복습과 시험 준비', 'past-exams'],
].map(([number, title, section, resource]) => ({
  ...resource,
  id: `written-chapter-${number}`,
  number,
  title,
  section,
  filename: resource?.filename ?? `${title.replaceAll(' ', '_')}.md`,
}));

export const writtenTrack = {
  id: 'written',
  title: '필기',
  englishTitle: 'WRITTEN',
  examType: 'CBT',
  examQuestionCount: 80,
  examMinutes: 120,
  examDuration: '2시간',
  coverImage: '/images/written-cbt.png',
  coverAlt: '컴퓨터 모니터에 표시된 정보처리기사 CBT 문제를 푸는 수험생',
  textbook: {
    title: '수제비 2027 정보처리기사 필기 기본서',
    cover: '/images/textbook-written-2027.jpg',
    status: '사용 교재',
  },
  subtitle: '개념을 연결하고, 기출로 완성하기',
  description: '소프트웨어 개발부터 데이터베이스, 프로그래밍, 정보시스템 구축관리까지 학습합니다.',
  totalHours: 40,
  scheduledHours: 40,
  duration: '1개월',
  sessionCount: 10,
  chapters: writtenChapters,
  available: true,
  materialsStatus: '챕터별 강의자료 제공',
  scheduleNote: '학습 수준에 따라 진도는 조정될 수 있습니다.',
  sections: [
    { id: 'software', title: '소프트웨어 개발', description: '요구사항, 화면·애플리케이션·인터페이스 설계, 통합 구현, 패키징, 테스트' },
    { id: 'database', title: '데이터베이스 구축', description: 'SQL 응용·활용, 논리 설계와 물리 설계' },
    { id: 'programming', title: '프로그래밍 언어 활용', description: '서버 구현, 프로그래밍 언어와 응용 기술' },
    { id: 'systems', title: '정보시스템 구축관리', description: '개발방법론, 구축 관리, 소프트웨어·시스템 보안' },
    { id: 'past-exams', title: '기출 풀이와 전체 복습', description: '2023~2026년 기출 풀이와 시험 준비' },
  ],
  sessions: [
    session('written', 1, 'OT 및 소프트웨어 개발', ['시험 및 강의 소개', '자기 진단 테스트', '요구사항 확인', '화면 설계']),
    session('written', 2, '소프트웨어 개발', ['복습 쪽지 시험', '애플리케이션 설계', '인터페이스 설계', '통합 구현']),
    session('written', 3, '소프트웨어 개발', ['복습 쪽지 시험', '패키징', '테스트 관리', '인터페이스 구현']),
    session('written', 4, '데이터베이스 구축', ['복습 쪽지 시험', 'SQL 응용', 'SQL 활용', '논리 설계']),
    session('written', 5, '데이터베이스 구축', ['복습 쪽지 시험', '물리 설계', '서버 구현', '프로그래밍 언어 활용']),
    session('written', 6, '프로그래밍 언어 활용', ['복습 쪽지 시험', '응용 기술 활용', '개발방법론', '정보시스템 구축 관리']),
    session('written', 7, '정보시스템 구축관리', ['복습 쪽지 시험', '소프트웨어 보안', '시스템 보안', '추가 문제 풀이']),
    session('written', 8, '기출 풀이와 해설', ['2026년 기출 풀이 및 해설', '2025년 기출 풀이 및 해설']),
    session('written', 9, '기출 풀이와 해설', ['2024년 기출 풀이 및 해설', '2023년 기출 풀이 및 해설']),
    session('written', 10, '전체 복습과 시험 준비', ['전체 리뷰 및 복습', '시험 준비 및 당부사항']),
  ],
};

export const practicalTrack = {
  id: 'practical',
  title: '실기',
  englishTitle: 'PRACTICAL',
  examType: 'PBT',
  examQuestionCount: 20,
  examMinutes: 150,
  examDuration: '2시간 30분',
  coverImage: '/images/practical-pbt.png',
  coverAlt: '볼펜으로 정보처리기사 실기 시험지에 답안을 작성하는 수험생',
  textbook: {
    title: '수제비 2027 정보처리기사 실기 기본서',
    cover: null,
    status: '출간 준비 중',
  },
  subtitle: '직접 풀어보며, 실전 감각 쌓기',
  description: '핵심 이론을 정리하고 C, Java, Python과 SQL 기출을 직접 연습합니다.',
  totalHours: 56,
  scheduledHours: 48,
  duration: '1.5개월',
  sessionCount: 12,
  available: true,
  materialsStatus: '강의자료와 기출 연습 제공',
  // The source schedule and day-by-day plan differ; retain both instead of inventing two days.
  scheduleNote: '원문 운영표는 56시간·1.5개월, 상세 계획은 12일차·48시간이며 상세 제목은 2개월로 기재되어 있습니다. 실제 수업 일정은 별도 확정됩니다.',
  sections: [
    { id: 'theory', title: '핵심 이론', description: '요구사항 확인부터 제품 소프트웨어 패키징까지', available: true, resources: Object.values(lectures) },
    { id: 'programming', title: '프로그래밍 기출', description: 'C, Java, Python 코드 해석과 출력 결과 연습', available: true, resources: [exercises.c, exercises.java, exercises.python] },
    { id: 'sql', title: 'SQL 실습', description: 'SQL 응용과 기출 문제 풀이', available: true, resources: [lectures.sql, exercises.sql] },
    { id: 'quizzes', title: '과목별 문제풀이', description: '단답형·서술형 문제로 핵심 개념 복습', available: true, resources: [{ id: 'quizzes', type: 'quiz', title: '과목별 문제풀이', href: '/quizzes' }] },
  ],
  sessions: [
    session('practical', 1, 'OT 및 요구사항 확인', ['실기 시험 소개', '자기 진단 테스트', '요구사항 확인', '데이터 입출력 구현'], [orientation, lectures.requirements, lectures.database]),
    session('practical', 2, '소프트웨어 개발', ['복습 쪽지 시험', '통합 구현', '서버 프로그램 구현', '인터페이스 구현'], [lectures.integration, lectures.server, lectures.interfaces]),
    session('practical', 3, '소프트웨어 개발', ['복습 쪽지 시험', '화면 설계', '애플리케이션 테스트 관리', '구현 파트 복습'], [lectures.screen, lectures.testing]),
    session('practical', 4, 'SQL', ['SQL 응용', 'SQL 실습'], [lectures.sql, exercises.sql]),
    session('practical', 5, '소프트웨어 개발 보안', ['복습 쪽지 시험', '소프트웨어 개발 보안 설계', '소프트웨어 개발 보안 구현'], [lectures.security]),
    session('practical', 6, 'C언어 활용', ['C언어 활용'], [lectures.programming, exercises.c]),
    session('practical', 7, 'Java 언어 활용', ['Java 언어 활용'], [lectures.programming, exercises.java]),
    session('practical', 8, 'Python 언어 활용', ['Python 언어 활용', '프로그래밍 언어 활용 정리'], [lectures.programming, exercises.python]),
    session('practical', 9, '응용 SW 기초 기술 활용', ['복습 쪽지 시험', '응용 SW 기초 기술 활용', '제품 소프트웨어 패키징', '추가 문제 풀이'], [lectures.fundamentals, lectures.packaging]),
    session('practical', 10, 'SQL 복습과 기출 풀이', ['SQL 복습', '기출 풀이 및 해설'], [exercises.sql]),
    session('practical', 11, 'C 복습과 기출 풀이', ['C언어 복습', '기출 풀이 및 해설'], [exercises.c]),
    session('practical', 12, 'Java 복습과 기출 풀이', ['Java 복습', '기출 풀이 및 해설'], [exercises.java]),
  ],
};

export const curriculum = {
  written: writtenTrack,
  practical: practicalTrack,
};

export const tracks = [writtenTrack, practicalTrack];

export function getTrack(id) {
  return curriculum[id] || null;
}
