import { redirect } from 'next/navigation';
import { isLocalTeacherMode } from '@/lib/appMode';

export const dynamic = 'force-dynamic';

export default function Home() {
  if (isLocalTeacherMode()) {
    redirect('/admin');
  }
  redirect('/auth/login');
}
