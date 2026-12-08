import { redirect } from 'next/navigation';
import { getAuthState } from '@/lib/auth';
import AuthForm from '@/components/AuthForm';

export const metadata = { title: '로그인' };
export default async function LoginPage() {
  const state = await getAuthState();
  if (state.user) redirect('/');
  return <AuthForm configured={state.configured} unavailable={state.unavailable}/>;
}
