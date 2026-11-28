const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const User = require('./models/User');

const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';
const MONGO_URI = 'mongodb://127.0.0.1:27017/visiospark_fixed';

// Disable stack trace leaks in Express
app.set('env', 'production');
app.disable('x-powered-by');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax'
    }
  })
);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shared credential validator for /api/login and /api/quick-login.
 * Rejects non-string inputs (e.g. NoSQL operators) with 400 and verifies bcrypt hash.
 */
async function authenticateCredentials(req, res, successMessage) {
  const { username, password } = req.body || {};

  if (username === undefined || username === '') {
    return res.status(401).json({ error: 'Username and password are required' });
  }
  if (typeof username !== 'string') {
    return res.status(400).json({ error: 'Invalid input: username must be a string' });
  }
  if (password === undefined || password === '') {
    return res.status(401).json({ error: 'Username and password are required' });
  }
  if (typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid input: password must be a string' });
  }

  const user = await User.findOne({ username: String(username) });
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const passwordValid = await bcrypt.compare(password, user.password);
  if (!passwordValid) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  req.session.userId = user._id;
  req.session.numericId = user.id;
  req.session.username = user.username;
  req.session.role = user.role;

  return res.status(200).json({
    message: successMessage,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      display_name: user.display_name,
      email: user.email
    }
  });
}

// Redirect root to /login before static middleware
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Serve compiled React + Vite frontend
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// V1 Fix: strict string validation + bcrypt verification
app.post('/api/login', async (req, res, next) => {
  try {
    return await authenticateCredentials(req, res, 'Login successful');
  } catch (err) {
    return next(err);
  }
});

// V2 Fix: enforce same string validation + bcrypt password verification
app.post('/api/quick-login', async (req, res, next) => {
  try {
    return await authenticateCredentials(req, res, 'Quick login successful');
  } catch (err) {
    return next(err);
  }
});

// Dashboard API: requires active session
app.get('/api/dashboard', async (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: 'Session user not found' });
    }

    return res.status(200).json({
      marker: 'LOGGED_IN_USER_MARKER',
      id: user.id,
      username: user.username,
      role: user.role,
      display_name: user.display_name,
      email: user.email
    });
  } catch (err) {
    return next(err);
  }
});

// V3 Fix: ignore req.query.role / req.body.role; enforce server-side MongoDB role lookup
app.get('/api/admin', async (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(403).json({ error: 'Forbidden: admin role required' });
  }

  try {
    const user = await User.findById(req.session.userId);
    if (user && user.role === 'admin') {
      return res.status(200).json({
        status: 'ADMIN_PANEL_ACCESS_GRANTED',
        message: 'ADMIN_PANEL_ACCESS_GRANTED',
        effectiveRole: user.role,
        username: user.username
      });
    }

    return res.status(403).json({ error: 'Forbidden: admin role required' });
  } catch (err) {
    return next(err);
  }
});

// V4 Fix: object-level authorization checking currentUser.id === targetId || currentUser.role === 'admin'
app.get('/api/profile/:id', async (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const targetId = Number(req.params.id);
    if (Number.isNaN(targetId)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const currentUser = await User.findById(req.session.userId);
    if (!currentUser) {
      return res.status(401).json({ error: 'Session user not found' });
    }

    if (currentUser.id !== targetId && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: you may only view your own profile' });
    }

    const targetUser = await User.findOne({ id: targetId });
    if (!targetUser) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    return res.status(200).json({
      marker: `PROFILE_DATA_ID_${targetUser.id}`,
      id: targetUser.id,
      username: targetUser.username,
      display_name: targetUser.display_name,
      email: targetUser.email,
      role: targetUser.role
    });
  } catch (err) {
    return next(err);
  }
});

// Search API
app.get('/api/search', async (req, res, next) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  try {
    const allUsers = await User.find({}, 'id username display_name role').lean();
    const lower = q.toLowerCase();
    const results = q
      ? allUsers.filter(
          (u) =>
            u.username.toLowerCase().includes(lower) ||
            u.display_name.toLowerCase().includes(lower)
        )
      : [];
    return res.status(200).json({ query: q, results });
  } catch (err) {
    return next(err);
  }
});

// V5 Fix: HTML-escape <, >, &, ", and ' in /search-raw
app.get('/search-raw', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const safeQuery = escapeHtml(q);
  res.status(200).type('text/html').send(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Raw Search - VisioSpark</title>
</head>
<body>
  <h1>Directory Search (Raw)</h1>
  <div id="search-output">Search query: ${safeQuery}</div>
  <p><a href="/search">Back to App Search</a></p>
</body>
</html>`
  );
});

// Logout: destroy session and clear cookie
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    res.clearCookie('connect.sid');
    if (err) {
      return res.status(500).json({ error: 'Failed to destroy session' });
    }
    return res.status(200).json({ message: 'Logged out' });
  });
});

// SPA fallback route for React Router
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler without stack trace leaks
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  return res.status(err.status || 500).json({ error: 'Internal server error' });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB:', MONGO_URI);
    app.listen(PORT, HOST, () => {
      console.log(`Fixed app listening on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
