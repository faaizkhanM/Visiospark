import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Mail, Building2, BadgeCheck, ArrowLeft, AlertCircle } from 'lucide-react';

const DEPARTMENTS = {
  1: 'Platform Engineering',
  2: 'Security Analytics',
  3: 'Root Operations & Governance'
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:border-blue-300 hover:text-[#2563EB] hover:-translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((empId) => {
            const active = String(id) === String(empId);
            return (
              <Link
                key={empId}
                to={`/profile/${empId}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-blue-300 hover:text-[#0F172A]'
                }`}
              >
                Employee #{empId}
              </Link>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="workspace-card rounded-2xl p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#0F172A]">Profile Unavailable</h1>
          <p className="text-sm text-[#475569]">{error}</p>
          <Link
            to="/login"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-sm font-semibold text-white transition"
          >
            Sign In
          </Link>
        </div>
      )}

      {!error && !profile && (
        <div className="workspace-card rounded-2xl p-8 text-sm text-[#475569] font-mono">
          Fetching employee record #{id}...
        </div>
      )}

      {profile && (
        <div className="workspace-card rounded-2xl overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-blue-100 via-sky-50 to-teal-50 border-b border-[#E2E8F0]" />
          <div className="px-6 sm:px-8 pb-8">
            <div className="-mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <img
                  src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(profile.username)}`}
                  alt={profile.username}
                  className="h-24 w-24 rounded-2xl bg-white border-2 border-white shadow-md p-1"
                />
                <div className="pb-1">
                  <h1 className="text-2xl font-bold text-[#0F172A]">{profile.display_name}</h1>
                  <div className="text-xs font-mono text-[#475569]">@{profile.username}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono bg-blue-50 border border-blue-200 text-[#2563EB] uppercase">
                  {profile.role}
                </span>
                <span className="px-3 py-1 rounded-lg text-xs font-mono bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]">
                  {profile.marker}
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#2563EB] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs text-[#475569]">Email Address</div>
                  <div className="text-sm font-mono text-[#0F172A] truncate">{profile.email}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-3">
                <Building2 className="h-4 w-4 text-[#0EA5E9] shrink-0" />
                <div>
                  <div className="text-xs text-[#475569]">Department</div>
                  <div className="text-sm font-medium text-[#0F172A]">
                    {DEPARTMENTS[profile.id] || 'AegisCorp Operations'}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs text-[#475569]">Badge ID</div>
                    <div className="text-xs font-mono text-[#0F172A]">
                      AEGIS-EMP-{String(profile.id).padStart(4, '0')}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-emerald-600">ACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
