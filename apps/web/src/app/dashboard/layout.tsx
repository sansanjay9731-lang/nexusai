'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: 'LayoutDashboard' },
  { href: '/dashboard/apps', label: 'Apps', icon: 'Boxes' },
  { href: '/dashboard/templates', label: 'Templates', icon: 'FileCode' },
  { href: '/dashboard/deployments', label: 'Deployments', icon: 'Rocket' },
  { href: '/dashboard/agents', label: 'Agent Tasks', icon: 'Bot' },
  { href: '/dashboard/tenants', label: 'Tenants', icon: 'Building2' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'Settings' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-6">
          <Link href="/dashboard" className="text-2xl font-bold text-nexus-400">
            Nexus
          </Link>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-nexus-600 text-white'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white',
                )}
              >
                <span className="w-5 h-5 flex items-center justify-center text-xs">
                  {item.icon.slice(0, 2)}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-800">
          <button
            onClick={() => {
              localStorage.removeItem('nexus_token');
              window.location.href = '/login';
            }}
            className="w-full px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors text-left"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6">
          <h1 className="text-lg font-semibold text-gray-800">Dashboard</h1>
        </header>
        <main className="flex-1 p-6 bg-gray-50 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
