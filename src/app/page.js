import { requireUser, getUserProgress } from '@/lib/auth';
import PortalShell from '@/components/PortalShell';
import Dashboard from '@/components/Dashboard';

export default async function Home() {
  const user = await requireUser();
  const progress = await getUserProgress(user.id);
  return <PortalShell user={user}><Dashboard user={user} progress={progress} /></PortalShell>;
}
