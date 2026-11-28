import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Users,
  ShieldCheck,
  Search,
  ArrowUpRight,
  AlertCircle,
  Activity,
  KeyRound,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';

const WORKSPACE_COVER_IMG =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80';

const DIRECTORY_MATRIX = [
  {
    id: 1,
    name: 'Alice Mercer',
    username: 'alice',
    dept: 'Platform Engineering',
    clearance: 'TIER-1 // STAFF',
    lastActive: '2m ago'
  },
  {
    id: 2,
    name: 'Bob Vance',
    username: 'bob',
    dept: 'Security Analytics',
    clearance: 'TIER-2 // ANALYST',
    lastActive: '5m ago'
  },
  {
    id: 3,
    name: 'System Administrator',
    username: 'admin',
    dept: 'Root Governance',
    clearance: 'TIER-3 // ROOT',
    lastActive: 'Online now'
  }
];

const SECURITY_FEED = [
  {
    title: 'Session Token Rotation',
    detail: 'Automated express-session key rotation completed',
    time: '4m ago',
    to: '/admin',
    icon: KeyRound
  },
  {
    title: 'Directory Sync Completed',
    detail: '3 employee identities verified against Atlas',
    time: '12m ago',
    to: '/search?q=alice',
    icon: RefreshCw
  },
  {
    title: 'Firewall Rule Audit',
    detail: 'Zero-trust RBAC policy check queued for review',
    time: '28m ago',
    to: '/admin',
    icon: ShieldAlert
  }
];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/dashboard', { credentials: 'include' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Authentication required');
        return body;
      })
      .then((body) => setData(body))
      .catch((err) => setError(err.message));
  }, []);

  function scrollToDirectory() {
    const el = document.getElementById('employee-directory');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  if (error) {
    return (
      <div className="workspace-card rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#0F172A]">Session Required</h1>
        <p className="text-sm text-[#475569]">{error}</p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-sm font-semibold text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Sign In to Workspace
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="workspace-card rounded-2xl p-8 text-sm text-[#475569] font-mono">
        Loading workspace telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Full-Width Executive Hero Banner with Unsplash Cover Texture */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm">
        <img
          src={WORKSPACE_COVER_IMG}
          alt="AegisCorp Modern Workspace"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/65 to-blue-950/60" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-5 border border-white/60 shadow-lg flex items-center gap-4 max-w-2xl">
            <img
              src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(data.username)}`}
              alt={data.username}
              className="h-16 w-16 rounded-2xl bg-slate-100 border border-[#E2E8F0] shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                  Welcome back, {data.display_name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-blue-50 border border-blue-200 text-[#2563EB] uppercase">
                  {data.role}
                </span>
              </div>
              <p className="text-sm text-[#475569] mt-1">
                Operator <span className="font-mono text-[#0F172A]">@{data.username}</span> &bull;{' '}
                {data.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/profile/${data.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white hover:-translate-y-0.5 text-xs font-mono font-semibold text-[#0F172A] shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{data.marker}</span>
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 hover:-translate-y-0.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span>Admin Console</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Dense 4-Column Interactive KPI & Telemetry Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to={`/profile/${data.id}`}
          className="workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#475569]">My Employee Profile</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
              Active
            </span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-[#0F172A] font-mono">ID #{data.id}</span>
            <UserCheck className="h-5 w-5 text-[#2563EB]" />
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full w-4/5 bg-[#2563EB] rounded-full" />
          </div>
        </Link>

        <button
          type="button"
          onClick={scrollToDirectory}
          className="text-left workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#475569]">Team Directory</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-sky-50 text-[#0284C7] border border-sky-200">
              +14.2%
            </span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-[#0F172A] font-mono">3 Active</span>
            <Users className="h-5 w-5 text-[#0EA5E9]" />
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full w-full bg-[#0EA5E9] rounded-full" />
          </div>
        </button>

        <Link
          to="/admin"
          className="workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#475569]">Portal Security</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200">
              Protected
            </span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-[#0F172A] capitalize">{data.role}</span>
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full w-3/4 bg-indigo-600 rounded-full" />
          </div>
        </Link>

        <Link
          to="/search"
          className="workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#475569]">Global Record Search</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-teal-50 text-teal-700 border border-teal-200">
              99.98%
            </span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-[#0F172A]">Indexed</span>
            <Search className="h-5 w-5 text-teal-600" />
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full w-5/6 bg-teal-600 rounded-full" />
          </div>
        </Link>
      </section>

      {/* 2-Column Main Workspace Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (7 cols): Interactive Employee Directory & Access Matrix */}
        <div id="employee-directory" className="lg:col-span-7 workspace-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Employee Directory &amp; Access Matrix
              </h2>
              <p className="text-sm text-[#475569]">
                Click any operator record to inspect profile metadata and permissions.
              </p>
            </div>
            <Link
              to="/search"
              className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-blue-300 text-xs font-medium text-[#2563EB] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Search All &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {DIRECTORY_MATRIX.map((emp) => (
              <Link
                key={emp.id}
                to={`/profile/${emp.id}`}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-white hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${emp.username}`}
                    alt={emp.name}
                    className="h-11 w-11 rounded-full bg-white border border-[#E2E8F0] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0F172A] truncate">
                      {emp.name}{' '}
                      <span className="font-mono text-xs text-[#475569]">#{emp.id}</span>
                    </div>
                    <div className="text-xs text-[#475569] truncate">
                      {emp.dept} &bull; <span className="font-mono">{emp.clearance}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {emp.lastActive}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] group-hover:underline">
                    Inspect Profile <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right (5 cols): Live Security Feed & Policy Quick-Links */}
        <div className="lg:col-span-5 workspace-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#0F172A]">
                  Live Security Feed &amp; Policy Links
                </h2>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                LIVE
              </span>
            </div>

            <div className="space-y-3">
              {SECURITY_FEED.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    to={item.to}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-white hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 h-8 w-8 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center text-[#2563EB] shrink-0">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">{item.title}</div>
                        <div className="text-xs text-[#475569] mt-0.5">{item.detail}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-[#475569] shrink-0">
                      {item.time}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
