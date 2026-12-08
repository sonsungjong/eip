'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Check, CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';

export default function AuthForm({ configured, unavailable }) {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '요청을 처리하지 못했습니다.');
      if (mode === 'register') setSuccess(true);
      else { router.replace('/'); router.refresh(); }
    } catch (err) { setError(err.message || '서버에 연결하지 못했습니다.'); } finally { setBusy(false); }
  }
  function switchMode(value) { setMode(value); setError(''); setSuccess(false); }
  return <main className="auth-page">
    <section className="auth-story">
      <img className="auth-image" src="/images/practical-pbt.png" alt="볼펜으로 시험지에 답안을 작성하는 수험생" /><div className="auth-shade" />
      <a className="brand auth-brand" href="/login"><span className="brand-mark"><BookOpen size={25} /></span><span>정처기<span className="brand-sub">정보처리기사 학습실</span></span></a>
      <div className="auth-story-copy"><span className="auth-year">2027 INFORMATION PROCESSING ENGINEER</span><h1>배운 것들이 연결되면,<br />합격이 가까워집니다.</h1><p>필기부터 실기까지 함께하는<br />정보처리기사 필기 & 실기 학습 과정</p><div className="auth-tags"><span><Check size={15} />핵심 개념</span><span><Check size={15} />프로그래밍 실습</span><span><Check size={15} />기출 문제</span></div></div>
      <div className="auth-story-bottom"><span>작은 이해가 모여, 큰 자신감으로.</span><span>EIP CLASSROOM</span></div>
    </section>
    <section className="auth-form-side">
      <div className="auth-top-label"><span className="status-dot" />수강생 전용 학습 공간</div>
      <div className="auth-form-container">
        <div className="eyebrow">WELCOME TO CLASSROOM</div>
        <h2>{success ? '가입 신청이 완료됐어요.' : mode === 'login' ? '다시 만나 반가워요.' : '함께 공부할 준비가 됐나요?'}</h2>
        <p className="auth-subtitle">{success ? '선생님이 수강생 정보를 확인하고 승인하면 로그인할 수 있습니다.' : mode === 'login' ? '나의 학습을 이어갈 시간이에요.' : '수강생 정보를 입력하고 가입을 신청해 주세요.'}</p>
        {success ? <div className="signup-success"><CheckCircle2 size={46} /><strong>선생님의 승인을 기다리고 있어요.</strong><p>승인 전에는 학습 자료에 접근할 수 없습니다.</p><button className="btn btn-primary" onClick={() => switchMode('login')}>로그인으로 돌아가기<ArrowRight size={17} /></button></div> : <>
          <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>로그인</button><button className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>수강생 가입</button></div>
          {(!configured || unavailable) && <div className="form-message" role="status">{!configured ? '학습 서버를 준비 중입니다. 잠시 후 다시 방문해 주세요.' : '학습 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'}</div>}
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <label>이름<div className="input-wrap"><UserRound size={18} /><input name="name" placeholder="이름을 입력하세요" autoComplete="name" required minLength={2} maxLength={60} /></div></label>}
            <label>{mode === 'login' ? '이메일 또는 아이디' : '이메일'}<div className="input-wrap"><Mail size={18} /><input name="email" type={mode === 'register' ? 'email' : 'text'} placeholder={mode === 'login' ? '이메일 또는 관리자 아이디' : '이메일을 입력하세요'} autoComplete="username" required maxLength={254} /></div></label>
            <label>비밀번호<div className="input-wrap"><LockKeyhole size={18} /><input name="password" type={visible ? 'text' : 'password'} placeholder={mode === 'register' ? '10자 이상으로 입력하세요' : '비밀번호를 입력하세요'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required minLength={mode === 'register' ? 10 : 1} maxLength={128} /><button type="button" className="icon-button password-toggle" title={visible ? '비밀번호 숨기기' : '비밀번호 표시'} aria-label={visible ? '비밀번호 숨기기' : '비밀번호 표시'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {error && <div className="form-message error" role="alert">{error}</div>}
            <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18} /> : <>{mode === 'login' ? '로그인' : '가입 신청하기'}<ArrowRight size={18} /></>}</button>
          </form>
          <div className="auth-approval"><ShieldCheck size={18} /><span>선생님이 승인한 수강생만 이용할 수 있어요.</span></div>
        </>}
        <div className="auth-help">계정 이용에 어려움이 있나요?<span>담당 강사에게 문의해 주세요.</span></div>
      </div>
      <footer className="auth-footer">© {new Date().getFullYear()} 정처기 학습실. 함께 배우고 성장하는 공간.</footer>
    </section>
  </main>;
}
