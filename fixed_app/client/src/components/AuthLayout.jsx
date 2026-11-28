import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Shield,
  ShieldCheck,
  Users,
  CheckCircle2
} from 'lucide-react';
import { ComplianceMarquee, EnterpriseCtaBanner } from './SecurityMarquees';

export default function AuthLayout({
  mode,
  accounts = [],
  selectedUsername = '',
  onSelectAccount,
  children
}) {
  const navigate = useNavigate();
  const modeLabel = mode === 'sso' ? 'Quick SSO' : 'Sign In';

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/login');
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 overflow-x-hidden">
      {/* Band 1: Slim Top Navigation Bar */}
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 hover:border-blue-300 hover:text-blue-600 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 min-w-0 truncate"
            >
              <Link to="/login" className="hover:text-blue-600 truncate">
                AegisCorp Workspace
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-900 truncate">{modeLabel}</span>
            </nav>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-semibold text-emerald-700 shrink-0">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">PORTAL TELEMETRY:</span>
            <span>ONLINE</span>
          </div>
        </div>
      </header>

      {/* Band 2: Main 12-Column Split Container */}
      <main className="flex-1 flex items-center w-full">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Hero Panel (lg:col-span-7) */}
            <section className="lg:col-span-7 min-w-0 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 sm:p-8 lg:p-10 text-white relative overflow-hidden flex flex-col justify-between gap-6">
              <div className="pointer-events-none absolute -top-20 -left-20 h-80 w-80 rounded-full ambient-halo-cyan" />
              <div className="pointer-events-none absolute -bottom-20 -right-16 h-80 w-80 rounded-full ambient-halo-emerald" />

              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-mono text-cyan-300">
                  <Shield className="h-3.5 w-3.5" />
                  <span>AEGISCORP SECURITY &amp; WORKSPACE</span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
                  Welcome to AegisCorp Workspace
                </h1>
                <p className="text-sm sm:text-[15px] text-slate-300 max-w-xl leading-relaxed">
                  Unified employee identity portal for internal team operations, directory lookup,
                  and governance diagnostics.
                </p>
              </div>

              {/* 2 Compact Live Security Status Cards */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0 p-4 rounded-xl bg-white/10 border border-white/15 backdrop-blur flex items-start gap-3">
                  <span className="h-8 w-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">Zero-Trust Session Guard</div>
                    <div className="text-[11px] font-mono text-emerald-300 mt-0.5 truncate">
                      ACTIVE &bull; 99.98% UPTIME
                    </div>
                  </div>
                </div>

                <div className="min-w-0 p-4 rounded-xl bg-white/10 border border-white/15 backdrop-blur flex items-start gap-3">
                  <span className="h-8 w-8 rounded-lg bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      Role-Based Directory Access
                    </div>
                    <div className="text-[11px] font-mono text-cyan-300 mt-0.5 truncate">
                      3 OPERATORS SYNCHRONIZED
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Clickable Instant Account Selector Cards */}
              <div className="relative z-10 space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Instant Account Selector
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {accounts.map((acc) => {
                    const isSelected = selectedUsername === acc.username;
                    return (
                      <button
                        key={acc.username}
                        type="button"
                        onClick={() => onSelectAccount && onSelectAccount(acc)}
                        className={`min-w-0 text-left p-3 rounded-xl border transition cursor-pointer hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                          isSelected
                            ? 'bg-white/15 border-cyan-400 ring-2 ring-cyan-400/30'
                            : 'bg-white/5 border-white/15 hover:bg-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <img
                            src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(acc.username)}`}
                            alt={acc.displayName}
                            className="h-9 w-9 rounded-full bg-slate-800 border border-white/20 shrink-0"
                          />
                          {isSelected ? (
                            <CheckCircle2 className="h-4 w-4 text-cyan-300 shrink-0" />
                          ) : (
                            <span className="text-[11px] font-mono text-slate-400 shrink-0">
                              #{acc.id}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-white truncate">
                          {acc.displayName}
                        </div>
                        <div className="text-xs text-slate-300 truncate">{acc.roleLabel}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right Sign-In Form (lg:col-span-5) */}
            <section className="lg:col-span-5 min-w-0 rounded-2xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8 flex flex-col justify-center">
              <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
                <span className="text-sm font-semibold text-slate-900">Portal Sign In</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs shrink-0">
                  <Link
                    to="/login"
                    className={`px-3 py-1 rounded-md font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      mode === 'standard'
                        ? 'bg-[#2563EB] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standard Login
                  </Link>
                  <Link
                    to="/quick-login"
                    className={`px-3 py-1 rounded-md font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      mode === 'sso'
                        ? 'bg-[#0EA5E9] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Quick SSO
                  </Link>
                </div>
              </div>

              {children}
            </section>
          </div>
        </div>
      </main>

      {/* Band 3: Bottom Strip */}
      <footer className="w-full overflow-hidden">
        <EnterpriseCtaBanner />
        <ComplianceMarquee />
      </footer>
    </div>
  );
}
