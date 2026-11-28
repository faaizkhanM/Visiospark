import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, Lock, ArrowUpRight, Search, LayoutDashboard } from 'lucide-react';

const OPERATOR_ROSTER = [
  { id: 1, username: 'alice', displayName: 'Alice Mercer', role: 'user', dept: 'Platform Engineering' },
  { id: 2, username: 'bob', displayName: 'Bob Vance', role: 'user', dept: 'Security Analytics' },
  { id: 3, username: 'admin', displayName: 'System Administrator', role: 'admin', dept: 'Root Governance' }
];

export default function AdminPage() {
  const location = useLocation();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    setError('');
    fetch(`/api/admin${location.search}`, { credentials: 'include' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Forbidden');
        return body;
      })
      .then((body) => setResult(body))
      .catch((err) => setError(err.message));
  }, [location.search]);

  if (error) {
    return (
      <div className="workspace-card rounded-2xl p-8 text-center space-y-4 border-rose-200 bg-rose-50/40">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#0F172A]">Admin Console Restricted</h1>
        <p className="text-sm text-rose-700 font-mono">{error}</p>
        <Link
          to="/dashboard"
          className="inline-flex items-center px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-sm font-semibold text-white transition"
        >
          Return to Overview
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="workspace-card rounded-2xl p-8 text-sm text-[#475569] font-mono">
        Verifying administrative clearance...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-rose-50 to-white border border-amber-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Admin Console</h1>
            <p className="text-xs font-mono text-[#475569]">
              EFFECTIVE_ROLE: {result.effectiveRole} &bull; OPERATOR: {result.username}
            </p>
          </div>
        </div>

        <span className="px-3.5 py-1.5 rounded-lg bg-rose-100 border border-rose-200 text-xs font-mono font-semibold text-rose-800">
          {result.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 workspace-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0F172A] mb-3">User Role Inspection</h2>
          <div className="space-y-2.5">
            {OPERATOR_ROSTER.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.id}`}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-white hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${u.username}`}
                    alt={u.displayName}
                    className="h-10 w-10 rounded-full bg-white border border-[#E2E8F0]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">{u.displayName}</div>
                    <div className="text-xs font-mono text-[#475569]">
                      @{u.username} &bull; {u.dept}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-white border border-[#E2E8F0] text-[#0F172A]">
                    {u.role}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#2563EB]" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Link
            to="/dashboard"
            className="block workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
          >
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Active Session</span>
              <LayoutDashboard className="h-4 w-4 text-[#2563EB]" />
            </div>
            <div className="text-lg font-bold text-[#0F172A] mt-2 font-mono">{result.username}</div>
            <div className="text-xs text-[#475569] mt-1 flex items-center justify-between">
              <span>Return to Overview</span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#2563EB]" />
            </div>
          </Link>

          <Link
            to="/search"
            className="block workspace-card rounded-2xl p-5 hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
          >
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-sm font-medium">Directory Audit</span>
              <Search className="h-4 w-4 text-[#0EA5E9]" />
            </div>
            <div className="text-lg font-bold text-[#0F172A] mt-2">3 Indexed Records</div>
            <div className="text-xs text-[#475569] mt-1 flex items-center justify-between">
              <span>Open Global Search</span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#0EA5E9]" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
