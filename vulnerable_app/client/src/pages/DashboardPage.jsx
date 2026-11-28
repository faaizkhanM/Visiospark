import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/dashboard', { credentials: 'include' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body.error || 'Not authenticated');
        }
        return body;
      })
      .then((body) => setData(body))
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <section className="card">
        <h1>Dashboard</h1>
        <div className="alert alert-error">{error}</div>
        <div className="actions">
          <Link to="/login" className="btn">Go to Login</Link>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="card">
        <h1>Dashboard</h1>
        <p className="subtitle">Loading session details...</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>Employee Dashboard</h1>
      <p className="subtitle">Active session summary</p>
      <div className="alert alert-success mono">{data.marker}</div>
      <div className="info-grid">
        <div className="info-row">
          <span>Display Name</span>
          <strong>{data.display_name}</strong>
        </div>
        <div className="info-row">
          <span>Username</span>
          <span className="mono">{data.username}</span>
        </div>
        <div className="info-row">
          <span>Role</span>
          <span className="mono">{data.role}</span>
        </div>
      </div>
      <div className="actions">
        <Link to={`/profile/${data.id}`} className="btn">My Profile</Link>
        <Link to="/admin" className="btn btn-secondary">Admin Panel</Link>
      </div>
    </section>
  );
}
