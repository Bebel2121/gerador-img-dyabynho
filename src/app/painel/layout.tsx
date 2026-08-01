import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/session';
import PanelShell from '@/components/panel/PanelShell';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role === 'admin') redirect('/admin');

  return <PanelShell user={user}>{children}</PanelShell>;
}
