import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/session';
import AdminShell from '@/components/panel/AdminShell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin') redirect('/painel');

  return <AdminShell>{children}</AdminShell>;
}
