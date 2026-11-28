import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Terminal, ExternalLink } from 'lucide-react';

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
      <div className="aegis-card rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h1 className="text-lg font-bold text-white">Directory Command Search</h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="search-q"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search operators by name or username (e.g. alice)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#090D16] border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition cursor-pointer"
          >
            Execute Query
          </button>
          {q && (
            <a
              href={`/search-raw?q=${encodeURIComponent(q)}`}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition"
            >
              <span>Raw HTML</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </form>

        {/* Live query preview preserving intentional V5 Reflected XSS */}
        {q && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#090D16] border border-cyan-500/25 text-xs text-slate-300 font-mono">
            Live Query Preview: <span dangerouslySetInnerHTML={{ __html: q }} />
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="aegis-card rounded-2xl p-6 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Matching Operators ({results.length})
          </h2>
          <div className="space-y-2">
            {results.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.id}`}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#090D16] border border-white/10 hover:border-cyan-400/40 transition"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`}
                    alt={u.username}
                    className="h-9 w-9 rounded-full bg-slate-800"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">{u.display_name}</div>
                    <div className="text-xs font-mono text-slate-400">@{u.username}</div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-white/5 border border-white/10 text-slate-300">
                  {u.role}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
