import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, User, Lock, Eye, EyeOff, ArrowRight, RotateCcw, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';

const DEMO_ACCOUNTS = [
  { id: 1, displayName: 'Alice Mercer', roleLabel: 'Staff • User', username: 'alice', password: 'Alice@123' },
  { id: 2, displayName: 'Bob Vance', roleLabel: 'Analyst • User', username: 'bob', password: 'Bob@123' },
  { id: 3, displayName: 'System Admin', roleLabel: 'Root • Admin', username: 'admin', password: 'Admin@123' }
];

export default function QuickLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedHint, setSelectedHint] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function handleSelectAccount(acc) {
    setUsername(acc.username);
    setPassword(acc.password);
    setSelectedHint(`Autofilled ${acc.displayName} (@${acc.username}) for Quick SSO`);
    setError('');
  }

  function handleReset() {
    setUsername('');
    setPassword('');
    setSelectedHint('');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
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
    <AuthLayout
      mode="sso"
      accounts={DEMO_ACCOUNTS}
      selectedUsername={username}
      onSelectAccount={handleSelectAccount}
    >
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-xs font-mono text-[#0EA5E9] mb-2">
          <Zap className="h-3 w-3" />
          Quick SSO (Hardened)
        </div>
        <h2 className="text-xl font-bold text-[#0F172A]">Quick SSO Sign In</h2>
        <p className="text-sm text-[#475569] mt-1">
          Corporate workspace access with password verification enforced.
        </p>
      </div>

      {selectedHint && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs font-medium text-[#0284C7]">
          {selectedHint}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="quick-username" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Corporate Username
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="quick-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alice"
              required
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[15px] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#0EA5E9] focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="quick-password" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="quick-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[15px] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#0EA5E9] focus:ring-2 focus:ring-sky-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 hover:-translate-y-0.5 text-[15px] font-semibold text-white shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <span>Sign In with Quick SSO</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1.5 py-1"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Back to Welcome / Reset</span>
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </AuthLayout>
  );
}
