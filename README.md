# 이음 정보처리기사 학습실

손성종 선생님의 2027 필기·실기 커리큘럼을 기반으로 한 학생 전용 학습 포털입니다.

## 실행

```powershell
npm install
npm run db:setup
npm run dev
```

개발 서버: http://localhost:3000

환경변수는 프로젝트 루트의 `.env` 하나에서 관리합니다. 실제 `.env`는 Git에서 제외됩니다. 신규 설치에서는 `.env.example`의 항목을 참고해 `.env`를 생성하세요.

`DATABASE_URL`은 서버에서만 사용합니다. 외부 PostgreSQL에 접속할 때 서버 방화벽과 PostgreSQL 접근 규칙에서 애플리케이션 호스트를 허용해야 합니다. 비밀번호에 특수문자가 있으면 연결 문자열에서 URL 인코딩하세요.

`APP_ORIGIN`은 브라우저에서 접근하는 주소와 정확히 일치해야 합니다. 로컬에서는 `http://localhost:3000`, 배포 시에는 실제 HTTPS 주소로 바꾸세요. 인증 쿠키는 프로덕션에서 Secure로 설정되므로 배포 시 HTTPS가 필요합니다. `TRUST_PROXY=true`는 프록시가 외부의 X-Forwarded-For를 신뢰하지 않고 직접 덮어쓰도록 설정된 경우에만 사용하세요.

## 관리자 계정

`.env`에서 `ADMIN_USERNAME`, `ADMIN_NAME`, `ADMIN_PASSWORD`를 설정한 뒤 실행합니다. 관리자 로그인에는 아이디 또는 이메일을 사용할 수 있습니다. 초기 관리자 비밀번호는 4~128자이며 학생 가입 비밀번호는 10~128자입니다. `ADMIN_EMAIL`은 선택 항목입니다.

```powershell
npm run admin:create
```

명령은 활성 관리자 계정을 생성하며 이미 존재하는 계정은 덮어쓰지 않습니다. 생성 후 `.env`의 `ADMIN_PASSWORD`는 비워도 로그인에 영향을 주지 않습니다.

## 학생 가입과 승인

1. 학생은 첫 화면의 수강생 가입에서 이름, 이메일, 비밀번호를 입력합니다.
2. 가입 신청은 승인 대기 상태로 저장됩니다.
3. 관리자는 로그인 후 학생 관리 화면에서 수강생을 승인합니다.
4. 승인된 학생만 로그인하여 필기·실기 과정, 자료실, 문제풀이에 접근할 수 있습니다.
5. 관리자가 이용을 중지하면 기존 로그인 세션도 해제됩니다.

학습 진도는 계정별로 PostgreSQL에 저장됩니다. 수업 파일은 인증된 다운로드 API를 통해 제공됩니다. 과거 GitHub 공개 저장소에 이미 공개된 파일 자체의 공개 범위를 바꾸지는 않습니다.

필기 전용 자료는 현재 등록되어 있지 않아 커리큘럼과 준비 상태를 표시합니다. 실기 강의 12개 과목과 기존 C·Java·Python·SQL 연습, 문제집을 연결했습니다. 실기 원문 커리큘럼은 운영표 56시간과 상세 계획 48시간이 달라 화면에서 상세 차시를 기준으로 표시하고 안내를 남겼습니다.

## 데이터베이스

```powershell
npm run db:setup
```

외부 DB의 `eip` 스키마에 `users`, `sessions`, `auth_throttle`, `student_progress` 테이블을 생성합니다. 기존의 다른 스키마와 학생 데이터는 변경하지 않습니다.

비밀번호는 scrypt 해시로, 세션 토큰은 SHA-256 해시로 저장합니다. DB 연결 문자열은 클라이언트로 전달되지 않습니다.

## 검증과 배포

```powershell
npm test
$env:EIP_DB_TESTS='1'
node --env-file=.env --test tests/auth-db.test.mjs
npm run build
npm start
```

DB 통합 테스트는 트랜잭션을 롤백하여 테스트 계정을 남기지 않습니다. 브라우저 검증 스크립트는 `npm run test:browser`로 실행하며 테스트 종료 후 자체 생성 계정을 제거합니다. 실행 중인 개발 서버와 Playwright의 Chromium 또는 Microsoft Edge가 필요합니다.

배포 전 `.env`의 `APP_ORIGIN`을 서비스의 실제 HTTPS 주소로 변경하세요. DB 연결 암호화는 PostgreSQL 서버의 SSL 설정과 연결 문자열에 따릅니다. 사진 출처: Unsplash (도서관, 컴퓨터 학습 장면).
