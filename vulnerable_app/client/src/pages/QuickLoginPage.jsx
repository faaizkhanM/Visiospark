import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, User, ArrowRight, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';

const DEMO_SSO_USERS = [
  { label: 'Alice - Staff', username: 'alice' },
  { label: 'Bob - Analyst', username: 'bob' },
  { label: 'Admin - Root', username: 'admin' }
];

export default function QuickLoginPage() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Quick SSO failed');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      setError('Network error');
    }
  }

  return (
    <AuthLayout mode="sso">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-[11px] font-mono text-cyan-300 mb-2">
          <Zap className="h-3 w-3" />
          Passwordless Fast SSO
        </div>
        <h1 className="text-xl font-bold text-white">Fast SSO Workspace Access</h1>
        <p className="text-xs text-slate-400 mt-1">
          One-click internal directory sign-in by corporate username.
        </p>
      </div>

      <div className="mb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
          Demo Autofill
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_SSO_USERS.map((demo) => (
            <button
              key={demo.username}
              type="button"
              onClick={() => {
                setUsername(demo.username);
                setError('');
              }}
              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-xs text-slate-300 transition cursor-pointer"
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="quick-username" className="block text-xs font-medium text-slate-300 mb-1.5">
            Corporate Username
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="quick-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alice"
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#090D16] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-sm font-semibold text-white transition cursor-pointer"
        >
          <span>Continue with Fast SSO</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <div className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </AuthLayout>
  );
}
