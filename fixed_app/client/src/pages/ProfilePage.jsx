import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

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
        if (!res.ok) {
          throw new Error(body.error || 'Failed to load profile');
        }
        return body;
      })
      .then((body) => setProfile(body))
      .catch((err) => setError(err.message));
  }, [id]);

  return (
    <section className="card">
      <h1>Employee Profile</h1>
      <p className="subtitle">Account record #{id}</p>
      {error && (
        <>
          <div className="alert alert-error">{error}</div>
          <div className="actions">
            <Link to="/login" className="btn">Login</Link>
          </div>
        </>
      )}
      {profile && (
        <>
          <div className="alert alert-success mono">{profile.marker}</div>
          <div className="info-grid">
            <div className="info-row">
              <span>Display Name</span>
              <strong>{profile.display_name}</strong>
            </div>
            <div className="info-row">
              <span>Email</span>
              <span className="mono">{profile.email}</span>
            </div>
            <div className="info-row">
              <span>Username</span>
              <span className="mono">{profile.username}</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
