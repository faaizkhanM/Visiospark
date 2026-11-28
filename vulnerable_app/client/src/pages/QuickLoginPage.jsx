import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
        setError(data.error || 'Quick login failed');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      setError('Network error');
    }
  }

  return (
    <section className="card">
      <h1>Quick Login</h1>
      <p className="subtitle">One-click workspace access by username.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="quick-username">Username</label>
          <input
            id="quick-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alice"
            required
          />
        </div>
        <button type="submit" className="btn">Quick Sign In</button>
      </form>
      {error && <div className="alert alert-error">{error}</div>}
    </section>
  );
}
