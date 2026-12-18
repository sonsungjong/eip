'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, BookOpen, CalendarDays, ChevronDown, ChevronRight, Code2, FileText, FolderOpen, GraduationCap, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Users, X } from 'lucide-react';
import { tracks } from '@/lib/curriculum';

const navigation = [
  { href: '/', label: '대시보드', icon: LayoutDashboard },
  { href: '/courses/written', label: '필기 학습', icon: BookOpen },
  { href: '/courses/practical', label: '실기 학습', icon: Code2 },
  { href: '/curriculum', label: '커리큘럼', icon: CalendarDays },
  { href: '/library', label: '학습 자료실', icon: FolderOpen },
];
const searchItems = [
  ...tracks.map(t => ({ title: `정보처리기사 ${t.title}`, meta: '학습 과정', href: `/courses/${t.id}` })),
  ...tracks.flatMap(t => (t.chapters ?? t.sessions).map(s => ({
    title: s.title,
    meta: t.chapters ? `${t.title} 챕터 ${s.number}` : `${t.title} ${s.day}일차`,
    href: `/courses/${t.id}#${s.id}`,
  }))),
  { title: '강의자료', meta: '실기 핵심 이론', href: '/lectures' },
  { title: '과목별 문제풀이', meta: '실기 문제', href: '/quizzes' },
  ...['c', 'java', 'python', 'sql'].map(c => ({ title: c === 'c' ? 'C언어' : c.toUpperCase(), meta: '프로그래밍 연습', href: `/learn/${c}` })),
];

export default function PortalShell({ user, children, title }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const searchDialog = useRef(null);
  const searchTrigger = useRef(null);
  const practicalPage = /^\/(learn|lectures|quizzes)(\/|$)/.test(pathname);
  const current = navigation.find(n => n.href === '/' ? pathname === '/' : pathname.startsWith(n.href));
  const filtered = searchItems.filter(i => `${i.title} ${i.meta}`.toLowerCase().includes(query.toLowerCase())).slice(0, 9);
  useEffect(() => {
    if (!searchOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleKey(event) {
      if (event.key === 'Escape') { setSearchOpen(false); return; }
      if (event.key !== 'Tab') return;
      const items = searchDialog.current?.querySelectorAll('a[href], button, input');
      if (!items?.length) return;
      const first = items[0], last = items[items.length-1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', handleKey);
      searchTrigger.current?.focus();
    };
  }, [searchOpen]);
  async function logout() {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error();
      router.replace('/login'); router.refresh();
    } catch { setLogoutError('로그아웃하지 못했습니다. 다시 시도해 주세요.'); }
  }
  return <div className="portal">
    {mobileOpen && <button className="sidebar-scrim" aria-label="메뉴 닫기" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? 'is-open' : ''}`} inert={searchOpen || undefined}>
      <Link href="/" className="brand" aria-label="정처기 학습실 홈"><span className="brand-mark"><BookOpen size={23} /></span><span>정처기<span className="brand-sub">정보처리기사 학습실</span></span></Link>
      <div className="workspace-label">STUDENT WORKSPACE</div>
      <nav className="main-nav" aria-label="주 메뉴">{navigation.map(({href,label,icon: Icon}) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href) || (href === '/courses/practical' && practicalPage);
        return <Link href={href} key={href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} onClick={() => setMobileOpen(false)}><Icon size={19} /><span>{label}</span>{active && <ChevronRight size={15} className="nav-end" />}</Link>;
      })}</nav>
      {user.role === 'admin' && <><div className="workspace-label admin-label">CLASS MANAGEMENT</div><nav className="main-nav"><Link href="/admin" className={pathname === '/admin' ? 'active' : ''}><Users size={19} />학생 관리</Link></nav></>}
      <div className="sidebar-bottom"><div className="instructor-avatar"><GraduationCap size={17}/></div><div><strong>담당 강사</strong><span>2027 정보처리기사 과정</span></div><ShieldCheck size={17} /></div>
    </aside>
    <div className="portal-main" inert={searchOpen || undefined}>
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button mobile-menu" title="메뉴 열기" aria-label="메뉴 열기" onClick={() => setMobileOpen(true)}><Menu size={21}/></button><span>내 학습실</span><ChevronRight size={14}/><strong>{title || current?.label || (pathname === '/admin' ? '학생 관리' : '실기 학습')}</strong></div>
        <div className="topbar-actions"><button ref={searchTrigger} className="search-trigger" aria-label="학습 내용 검색" onClick={() => setSearchOpen(true)}><Search size={17}/><span>학습 내용 검색</span></button><div className="profile-wrap"><button className="profile-trigger" aria-label="내 계정 메뉴" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}><span className="user-avatar">{user.name.slice(0,1)}</span><span className="profile-name">{user.name}<small>{user.role === 'admin' ? '관리자' : '수강생'}</small></span><ChevronDown size={14}/></button>{profileOpen && <div className="profile-menu"><strong>{user.name}</strong><span>{user.username || user.email}</span><button onClick={logout}><LogOut size={16}/>로그아웃</button>{logoutError && <p role="alert">{logoutError}</p>}</div>}</div></div>
      </header>
      <main className="portal-content">{children}</main>
      <footer className="portal-footer"><span>정처기 학습실</span><span>배운 것들이 연결되는 곳.</span><span>© {new Date().getFullYear()} 정처기</span></footer>
    </div>
    {searchOpen && <div className="modal-overlay" onClick={() => setSearchOpen(false)}><section ref={searchDialog} role="dialog" aria-modal="true" aria-labelledby="search-title" className="search-dialog" onClick={e => e.stopPropagation()}><div className="search-dialog-head"><Search size={21}/><label className="sr-only" id="search-title" htmlFor="global-search">학습 내용 검색</label><input id="global-search" autoFocus placeholder="과목, 언어, 학습 내용을 검색하세요" value={query} onChange={e=>setQuery(e.target.value)}/><button className="icon-button" aria-label="검색 닫기" onClick={()=>setSearchOpen(false)}><X size={19}/></button></div><div className="search-results">{filtered.length ? filtered.map((item,i)=><Link key={`${item.href}-${i}`} href={item.href} onClick={()=>setSearchOpen(false)}><FileText size={18}/><span>{item.title}<small>{item.meta}</small></span><ArrowUpRight size={16}/></Link>) : <p className="empty-state">검색 결과가 없습니다.</p>}</div></section></div>}
  </div>;
}
