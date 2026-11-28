const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_FIXED || 'websecurity_fixed';

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI is not set. Add it to .env in the project root.');
  process.exit(1);
}

// Disable stack trace leaks and Express fingerprinting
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

function normalizeUser(user) {
  const numericId = user.id !== undefined ? user.id : user.employeeId;
  const displayName = user.display_name || user.displayName || user.username;
  return {
    id: numericId,
    employeeId: numericId,
    username: user.username,
    role: user.role,
    display_name: displayName,
    displayName,
    email: user.email
  };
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

  const normalizedUsername = String(username).trim().toLowerCase();
  const user = await User.findOne({ username: normalizedUsername });
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const storedHash = user.passwordHash || user.password;
  if (!storedHash) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const passwordValid = await bcrypt.compare(password, storedHash);
  if (!passwordValid) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const normalized = normalizeUser(user);
  req.session.userId = user._id;
  req.session.numericId = normalized.id;
  req.session.username = normalized.username;
  req.session.role = normalized.role;

  return res.status(200).json({
    message: successMessage,
    user: normalized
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

    const normalized = normalizeUser(user);
    return res.status(200).json({
      marker: 'LOGGED_IN_USER_MARKER',
      ...normalized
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

// V4 Fix: object-level authorization checking currentUser numeric ID === targetId || admin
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

    const currentNumericId = Number(currentUser.employeeId || currentUser.id);
    if (currentNumericId !== targetId && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: you may only view your own profile' });
    }

    const targetUser = await User.findOne({
      $or: [{ id: targetId }, { employeeId: targetId }]
    });
    if (!targetUser) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const normalized = normalizeUser(targetUser);
    return res.status(200).json({
      marker: `PROFILE_DATA_ID_${normalized.id}`,
      ...normalized
    });
  } catch (err) {
    return next(err);
  }
});

// Search API
app.get('/api/search', async (req, res, next) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  try {
    const allUsers = await User.find({}, 'id employeeId username display_name displayName role email').lean();
    const normalized = allUsers.map(normalizeUser);
    const lower = q.toLowerCase();
    const results = q
      ? normalized.filter(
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
  <title>Raw Search - AegisCorp</title>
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
  .connect(MONGODB_URI, { dbName: DB_NAME })
  .then(() => {
    console.log(`Connected to MongoDB Atlas database: ${DB_NAME}`);
    app.listen(PORT, HOST, () => {
      console.log(`Fixed app listening on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
