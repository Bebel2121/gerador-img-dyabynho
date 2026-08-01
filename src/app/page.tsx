import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/session';

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) redirect('/login');
  if (user.role === 'admin') redirect('/admin');
  redirect('/painel');
}
