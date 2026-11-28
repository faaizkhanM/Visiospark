import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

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
        if (!res.ok) {
          throw new Error(body.error || 'Forbidden');
        }
        return body;
      })
      .then((body) => setResult(body))
      .catch((err) => setError(err.message));
  }, [location.search]);

  return (
    <section className="card">
      <h1>Admin Control Panel</h1>
      <p className="subtitle">Restricted administrative diagnostics</p>
      {result && (
        <>
          <div className="alert alert-success mono">{result.status}</div>
          <div className="info-grid">
            <div className="info-row">
              <span>Effective Role</span>
              <span className="mono">{result.effectiveRole}</span>
            </div>
            <div className="info-row">
              <span>Session User</span>
              <span className="mono">{result.username}</span>
            </div>
          </div>
        </>
      )}
      {error && <div className="alert alert-error">{error}</div>}
    </section>
  );
}
