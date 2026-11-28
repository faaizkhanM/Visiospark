import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  Activity,
  FileWarning,
  ShieldCheck,
  ArrowUpRight,
  Users,
  AlertCircle
} from 'lucide-react';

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

  if (error) {
    return (
      <div className="aegis-card rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-white">Session Required</h1>
        <p className="text-sm text-slate-400">{error}</p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition"
        >
          Return to Sign In
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="aegis-card rounded-2xl p-8 text-sm text-slate-400 font-mono">
        Loading AegisCorp operations telemetry...
      </div>
    );
  }

  const metrics = [
    {
      label: 'Active Nodes',
      value: '48 / 48',
      delta: 'US-EAST & EU-WEST',
      icon: Server,
      color: 'text-cyan-400'
    },
    {
      label: 'API Uptime',
      value: '99.98%',
      delta: '30-day SLA nominal',
      icon: Activity,
      color: 'text-emerald-400'
    },
    {
      label: 'Pending Audits',
      value: '3',
      delta: '1 high-priority review',
      icon: FileWarning,
      color: 'text-amber-400'
    }
  ];

  const directoryQuickLinks = [
    { id: 1, name: 'Alice Mercer', role: 'Staff Engineer', seed: 'alice' },
    { id: 2, name: 'Bob Vance', role: 'Security Analyst', seed: 'bob' },
    { id: 3, name: 'System Administrator', role: 'Root Admin', seed: 'admin' }
  ];

  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <div className="aegis-card rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(data.username)}`}
            alt={data.username}
            className="h-16 w-16 rounded-2xl bg-slate-800 border border-white/10 p-1"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Welcome back, {data.display_name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 uppercase">
                {data.role}
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Operator <span className="font-mono text-slate-200">@{data.username}</span> &bull;{' '}
              {data.email}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-[#090D16] border border-white/10 flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-500">Clearance</div>
              <div className="text-xs font-semibold text-slate-200">
                {data.role === 'admin' ? 'TIER-3 // ROOT' : 'TIER-1 // STANDARD'}
              </div>
            </div>
          </div>

          <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-mono text-cyan-300">
            {data.marker}
          </span>
        </div>
      </div>

      {/* 3 Internal Ops Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="aegis-card rounded-xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{m.label}</span>
                <Icon className={`h-4 w-4 ${m.color}`} />
              </div>
              <div className="text-2xl font-bold text-white mt-2 font-mono">{m.value}</div>
              <div className="text-xs text-slate-500 mt-1">{m.delta}</div>
            </div>
          );
        })}
      </div>

      {/* Quick Directory Links */}
      <div className="aegis-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Employee Directory Quick Access</h2>
          </div>
          <Link to="/search" className="text-xs text-cyan-400 hover:text-cyan-300 font-medium">
            Open Search &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {directoryQuickLinks.map((emp) => (
            <Link
              key={emp.id}
              to={`/profile/${emp.id}`}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#090D16] border border-white/10 hover:border-indigo-400/40 transition group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${emp.seed}`}
                  alt={emp.name}
                  className="h-9 w-9 rounded-full bg-slate-800 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate">{emp.name}</div>
                  <div className="text-xs text-slate-500 truncate">{emp.role}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-400 shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
