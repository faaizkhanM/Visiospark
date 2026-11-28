import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function QuickLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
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
        body: JSON.stringify({ username, password })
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
      <p className="subtitle">Workspace access (password verification enforced).</p>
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
        <div className="form-group">
          <label htmlFor="quick-password">Password</label>
          <input
            id="quick-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>
        <button type="submit" className="btn">Quick Sign In</button>
      </form>
      {error && <div className="alert alert-error">{error}</div>}
    </section>
  );
}
