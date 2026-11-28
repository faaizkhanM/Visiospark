import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Activity, Server, Lock } from 'lucide-react';

const DATA_CENTER_IMG =
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1400&q=80';

export default function AuthLayout({ mode, children }) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Half: Dark Data-Center Visual */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-10 overflow-hidden border-r border-white/10">
        <img
          src={DATA_CENTER_IMG}
          alt="AegisCorp Data Center"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#090D16]/95 via-[#090D16]/80 to-indigo-950/70" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-cyan-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide text-white">AEGISCORP</div>
            <div className="text-xs font-mono text-cyan-400">SOC-24 // INTERNAL OPS</div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 text-xs font-mono">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            AegisCorp Security Operations Center
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
            Unified Infrastructure &amp; Identity Command Plane
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Centralized telemetry, directory governance, and cluster diagnostics for authorized
            AegisCorp engineering and security personnel.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs font-mono text-slate-200">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Telemetry: ONLINE
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs font-mono text-slate-200">
              <Server className="h-3.5 w-3.5 text-cyan-400" />
              US-EAST-1: 99.98%
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs font-mono text-slate-200">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              Mesh: ACTIVE
            </span>
          </div>
        </div>

        <div className="relative z-10 text-xs font-mono text-slate-500">
          AEGISCORP INTERNAL OPS PORTAL &bull; BUILD v4.12.0
        </div>
      </div>

      {/* Right Half: Glassmorphic Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md aegis-glass rounded-2xl p-8 shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-semibold text-sm text-white">AegisCorp Ops</span>
            </div>

            <div className="inline-flex rounded-lg bg-[#090D16] p-1 border border-white/10 text-xs">
              <Link
                to="/login"
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  mode === 'standard'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Standard Login
              </Link>
              <Link
                to="/quick-login"
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  mode === 'sso'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Fast SSO
              </Link>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
