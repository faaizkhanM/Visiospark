import React from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import QuickLoginPage from './pages/QuickLoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';

function Navbar() {
  const navigate = useNavigate();

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST', credentials: 'include' });
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="brand">VisioSpark 2026 Portal</div>
      <nav className="nav-links">
        <Link to="/login">Login</Link>
        <Link to="/quick-login">Quick Login</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/profile/1">Profile</Link>
        <Link to="/admin">Admin</Link>
        <Link to="/search">Search</Link>
        <button type="button" className="btn btn-secondary" onClick={handleLogout}>
          Logout
        </button>
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/quick-login" element={<QuickLoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    </>
  );
}
