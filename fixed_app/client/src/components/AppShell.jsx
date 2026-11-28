import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Shield, LogOut } from 'lucide-react';
import BackBar from './BackBar';
import { LiveSecurityTicker, EnterpriseCtaBanner, ComplianceMarquee } from './SecurityMarquees';

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sessionUser, setSessionUser] = useState(null);

  useEffect(() => {
    fetch('/api/dashboard', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.username) setSessionUser(data);
      })
      .catch(() => {});
  }, [location.pathname]);

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST', credentials: 'include' });
    navigate('/login');
  }

  const navItems = [
    { to: '/dashboard', label: 'Overview', match: '/dashboard' },
    { to: `/profile/${sessionUser?.id || 1}`, label: 'Employee Directory', match: '/profile' },
    { to: '/search', label: 'Search', match: '/search' },
    { to: '/admin', label: 'Admin Console', match: '/admin' }
  ];

  const breadcrumbs = (() => {
    const base = { label: 'Overview', to: '/dashboard' };
    if (location.pathname.startsWith('/admin')) return [base, { label: 'Admin Console' }];
    if (location.pathname.startsWith('/profile')) {
      return [base, { label: 'Employee Directory', to: '/dashboard' }, { label: 'Profile' }];
    }
    if (location.pathname.startsWith('/search')) return [base, { label: 'Search' }];
    return [{ label: 'Overview' }];
  })();

  const avatarSeed = sessionUser?.username || 'alice';

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col">
      <LiveSecurityTicker />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 text-[#0F172A] font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
            >
              <span className="h-8 w-8 rounded-lg bg-[#0B132B] flex items-center justify-center text-emerald-400">
                <Shield className="h-4 w-4" />
              </span>
              <span className="hidden sm:inline">AegisCorp Security &amp; Workspace</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = location.pathname.startsWith(item.match);
                return (
                  <Link
                    key={item.match}
                    to={item.to}
                    className={`px-3 py-1.5 rounded-lg text-[15px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      active
                        ? 'bg-blue-50 text-[#2563EB]'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/profile/${sessionUser?.id || 1}`}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] hover:border-blue-300 hover:-translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(avatarSeed)}`}
                alt={avatarSeed}
                className="h-7 w-7 rounded-full bg-white border border-[#E2E8F0]"
              />
              <span className="text-sm font-medium text-[#0F172A]">
                {sessionUser?.display_name || sessionUser?.username || 'Account'}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6">
        <BackBar breadcrumbs={breadcrumbs} fallbackTo="/dashboard" />
        {children}
      </main>

      <EnterpriseCtaBanner />
      <ComplianceMarquee />
    </div>
  );
}
