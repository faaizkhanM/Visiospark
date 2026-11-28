import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Mail, Building2, BadgeCheck, AlertCircle } from 'lucide-react';

const DEPARTMENTS = {
  1: 'Platform Infrastructure',
  2: 'Security Operations (SOC)',
  3: 'Root Systems & Governance'
};

export default function ProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile(null);
    setError('');
    fetch(`/api/profile/${encodeURIComponent(id)}`, { credentials: 'include' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Failed to load profile');
        return body;
      })
      .then((body) => setProfile(body))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="aegis-card rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-white">Profile Unavailable</h1>
        <p className="text-sm text-slate-400">{error}</p>
        <Link
          to="/login"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="aegis-card rounded-2xl p-8 text-sm text-slate-400 font-mono">
        Fetching employee record #{id}...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="aegis-card rounded-2xl overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-indigo-600/30 via-cyan-600/20 to-slate-900 border-b border-white/10" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <img
                src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(profile.username)}`}
                alt={profile.username}
                className="h-24 w-24 rounded-2xl bg-slate-900 border-2 border-[#111827] shadow-xl p-1"
              />
              <div className="pb-1">
                <h1 className="text-xl font-bold text-white">{profile.display_name}</h1>
                <div className="text-xs font-mono text-slate-400">@{profile.username}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 uppercase">
                {profile.role}
              </span>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-[#090D16] border border-white/10 text-cyan-300">
                {profile.marker}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#090D16] border border-white/10 flex items-center gap-3">
              <Mail className="h-4 w-4 text-cyan-400 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">Corporate Email</div>
                <div className="text-sm font-mono text-slate-200">{profile.email}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#090D16] border border-white/10 flex items-center gap-3">
              <Building2 className="h-4 w-4 text-indigo-400 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">Department</div>
                <div className="text-sm text-slate-200">
                  {DEPARTMENTS[profile.id] || 'AegisCorp Operations'}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 p-4 rounded-xl bg-[#090D16] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BadgeCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-500">Badge Identifier</div>
                  <div className="text-xs font-mono text-slate-300">
                    AEGIS-EMP-{String(profile.id).padStart(4, '0')}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono text-emerald-400">VERIFIED</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
