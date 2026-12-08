import { Users } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import StudentManager from '@/components/StudentManager';
import './admin.css';

export const dynamic = 'force-dynamic';

export const metadata = { title: '학생 관리 | 정처기 학습실' };

export default async function AdminPage() {
  const user = await requireAdmin();
  return <PortalShell user={user}>
    <div className="admin-page">
      <header className="section-heading admin-heading">
        <div><p className="eyebrow">CLASS MANAGEMENT</p><h1>학생 관리</h1><p>가입 신청을 확인하고 학생의 학습실 이용 권한을 관리합니다.</p></div>
        <span className="admin-heading-icon" aria-hidden="true"><Users size={27} /></span>
      </header>
      <StudentManager />
    </div>
  </PortalShell>;
}
