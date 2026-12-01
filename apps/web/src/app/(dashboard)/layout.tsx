import Link from 'next/link';
import { LayoutDashboard, Users, Settings } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-white p-5 dark:border-slate-800 dark:bg-slate-900 md:block">
        <h2 className="mb-8 text-xl font-bold">Frontend Base</h2>

        <nav className="space-y-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LayoutDashboard size={18} />
            Dashboard
          </Link>

          <Link
            href="/dashboard/users"
            className="flex items-center gap-3 rounded-lg p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Users size={18} />
            Users
          </Link>

          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 rounded-lg p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Settings size={18} />
            Settings
          </Link>
        </nav>
      </aside>

      <main className="min-h-screen p-5 md:ml-64 md:p-8">{children}</main>
    </div>
  );
}
