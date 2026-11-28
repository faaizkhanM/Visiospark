import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ShieldAlert, Terminal, Power, RefreshCw, Database, Lock } from 'lucide-react';

const AUDIT_LOGS = [
  { ts: '11:18:04 UTC', actor: 'admin', event: 'CLUSTER_POLICY_SYNC', status: 'OK' },
  { ts: '11:12:41 UTC', actor: 'alice', event: 'DIRECTORY_QUERY', status: 'OK' },
  { ts: '10:59:19 UTC', actor: 'bob', event: 'TOKEN_REFRESH', status: 'OK' }
];

const ROSTER = [
  { id: 1, username: 'alice', role: 'user', dept: 'Platform Engineering' },
  { id: 2, username: 'bob', role: 'user', dept: 'Threat Intelligence' },
  { id: 3, username: 'admin', role: 'admin', dept: 'Root Operations' }
];

export default function AdminPage() {
  const location = useLocation();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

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
      <div className="rounded-2xl bg-rose-950/30 border border-rose-500/30 p-8 text-center space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-rose-200">Restricted Command Console</h1>
        <p className="text-sm text-rose-300/80 font-mono">{error}</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="aegis-card rounded-2xl p-8 text-sm text-slate-400 font-mono">
        Verifying command console clearance...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* High-contrast Red/Amber Restricted Console Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-rose-950/60 via-amber-950/40 to-[#111827] border border-rose-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Restricted Command Console</h1>
            <p className="text-xs text-amber-300/90 font-mono">
              EFFECTIVE_ROLE: {result.effectiveRole} &bull; OPERATOR: {result.username}
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-xs font-mono font-semibold text-rose-200">
          {result.status}
        </span>
      </div>

      {/* Simulated Cluster Controls */}
      <div className="aegis-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
          <Terminal className="h-4 w-4" />
          <span>Cluster Control Plane</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActionMsg('Cluster US-EAST-1 keys rotated (simulated).')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-medium text-amber-200 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Rotate Mesh Keys
          </button>
          <button
            type="button"
            onClick={() => setActionMsg('Snapshot triggered on visiospark_vuln (simulated).')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Database className="h-3.5 w-3.5" />
            Trigger DB Snapshot
          </button>
          <button
            type="button"
            onClick={() => setActionMsg('Maintenance drain armed (simulated).')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-200 cursor-pointer"
          >
            <Power className="h-3.5 w-3.5" />
            Drain Standby Nodes
          </button>
        </div>
        {actionMsg && (
          <div className="px-3 py-2 rounded-lg bg-[#090D16] border border-amber-400/25 text-xs font-mono text-amber-300">
            {actionMsg}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Audit Log Table */}
        <div className="aegis-card rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-white mb-3">Recent Security Audit Log</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-white/10 font-mono">
                <tr>
                  <th className="py-2">Timestamp</th>
                  <th className="py-2">Actor</th>
                  <th className="py-2">Event</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-slate-300">
                {AUDIT_LOGS.map((log, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 text-slate-400">{log.ts}</td>
                    <td className="py-2.5 text-cyan-300">{log.actor}</td>
                    <td className="py-2.5">{log.event}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Active User Roster */}
        <div className="aegis-card rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-white mb-3">Active Operator Roster</h2>
          <div className="space-y-2.5">
            {ROSTER.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#090D16] border border-white/10"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${u.username}`}
                    alt={u.username}
                    className="h-8 w-8 rounded-full bg-slate-800"
                  />
                  <div>
                    <div className="text-xs font-semibold text-white font-mono">{u.username}</div>
                    <div className="text-[11px] text-slate-400">{u.dept}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-white/5 border border-white/10 text-slate-300">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
