import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/require-user';
import { roleHome, type Locale } from '@/lib/routes';
export default async function Continue({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params,
    { user } = await requireUser(undefined, locale);
  redirect(roleHome(user.role, locale));
}
