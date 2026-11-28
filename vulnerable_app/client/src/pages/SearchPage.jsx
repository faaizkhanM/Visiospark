import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ExternalLink, ArrowUpRight } from 'lucide-react';

const SUGGESTED_CHIPS = ['alice', 'bob', 'admin', 'Engineering', 'Audit'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [input, setInput] = useState(q);
  const [results, setResults] = useState([]);

  useEffect(() => {
    setInput(q);
    fetch(`/api/search?q=${encodeURIComponent(q)}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => setResults(data.results || []))
      .catch(() => setResults([]));
  }, [q]);

  function handleSubmit(e) {
    e.preventDefault();
    setSearchParams(input ? { q: input } : {});
  }

  return (
    <div className="space-y-6">
      <div className="workspace-card rounded-2xl p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Global Search</h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Search employees by name or username across AegisCorp Security &amp; Workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="search-q"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search employees (e.g. alice)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[15px] text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 hover:-translate-y-0.5 text-sm font-semibold text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Search
          </button>
          {q && (
            <a
              href={`/search-raw?q=${encodeURIComponent(q)}`}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-blue-300 text-sm font-medium text-[#0F172A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span>Raw HTML</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#475569]">Suggested:</span>
          {SUGGESTED_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSearchParams({ q: chip })}
              className="px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] hover:border-blue-300 hover:bg-blue-50 hover:text-[#2563EB] text-xs font-medium text-[#475569] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Live query preview preserving intentional V5 Reflected XSS */}
        {q && (
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#0F172A]">
            Results for: <span className="font-mono" dangerouslySetInnerHTML={{ __html: q }} />
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="workspace-card rounded-2xl p-6 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#475569]">
            Matching Employees ({results.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {results.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.id}`}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-white hover:border-blue-300 hover:-translate-y-0.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`}
                    alt={u.username}
                    className="h-9 w-9 rounded-full bg-white border border-[#E2E8F0]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">{u.display_name}</div>
                    <div className="text-xs font-mono text-[#475569]">@{u.username}</div>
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
      )}
    </div>
  );
}
