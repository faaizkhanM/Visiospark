import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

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
    <section className="card">
      <h1>Directory Search</h1>
      <p className="subtitle">Search corporate employees by name or username.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="search-q">Query</label>
          <input
            id="search-q"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="alice"
          />
        </div>
        <div className="actions">
          <button type="submit" className="btn">Search</button>
          {q && (
            <a href={`/search-raw?q=${encodeURIComponent(q)}`} className="btn btn-secondary">
              View Raw HTML
            </a>
          )}
        </div>
      </form>

      {q && (
        <div className="alert alert-success">
          Showing results for: <span dangerouslySetInnerHTML={{ __html: q }} />
        </div>
      )}

      {results.length > 0 && (
        <div className="info-grid">
          {results.map((u) => (
            <div key={u.id} className="info-row">
              <span>{u.display_name}</span>
              <span className="mono">{u.username} ({u.role})</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
