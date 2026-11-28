import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  UserCheck,
  Search,
  ShieldAlert,
  LogOut,
  ChevronRight
} from 'lucide-react';

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [globalQuery, setGlobalQuery] = useState('');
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

  function handleGlobalSearch(e) {
    e.preventDefault();
    if (globalQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(globalQuery.trim())}`);
    } else {
      navigate('/search');
    }
  }

  const routeLabel = (() => {
    if (location.pathname.startsWith('/dashboard')) return 'Operations Overview';
    if (location.pathname.startsWith('/admin')) return 'Restricted Command Console';
    if (location.pathname.startsWith('/profile')) return 'Employee Identity Record';
    if (location.pathname.startsWith('/search')) return 'Directory Search';
    return 'Workspace';
  })();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, match: '/dashboard' },
    {
      to: `/profile/${sessionUser?.id || 1}`,
      label: 'My Profile',
      icon: UserCheck,
      match: '/profile'
    },
    { to: '/search', label: 'Directory Search', icon: Search, match: '/search' },
    { to: '/admin', label: 'Admin Console', icon: ShieldAlert, match: '/admin' }
  ];

  const avatarSeed = sessionUser?.username || 'aegis-guest';

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Navigation Sidebar */}
      <aside className="w-full md:w-64 shrink-0 bg-[#0D1322]/95 border-b md:border-b-0 md:border-r border-white/10 flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">AegisCorp</div>
              <div className="text-[11px] font-mono text-cyan-400">Internal Ops</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname.startsWith(item.match);
              return (
                <Link
                  key={item.match}
                  to={item.to}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-500/15 text-cyan-300 border border-indigo-400/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Header */}
        <header className="h-16 px-6 bg-[#0D1322]/80 backdrop-blur border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-400 truncate">
            <span className="font-mono text-xs text-slate-500">aegis-ops</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="text-slate-100 font-medium truncate">{routeLabel}</span>
          </div>

          <div className="flex items-center gap-4">
            <form onSubmit={handleGlobalSearch} className="hidden sm:block relative">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search directory..."
                className="w-56 pl-8 pr-3 py-1.5 rounded-lg bg-[#090D16] border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400/50"
              />
            </form>

            <Link
              to={`/profile/${sessionUser?.id || 1}`}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-white/5 border border-white/10 hover:border-white/20 transition"
            >
              <img
                src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(avatarSeed)}`}
                alt={avatarSeed}
                className="h-6 w-6 rounded-full bg-slate-800"
              />
              <span className="text-xs font-medium text-slate-200">
                {sessionUser?.username || 'guest'}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
