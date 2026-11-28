const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const User = require('./models/User');

const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_VULNERABLE || 'websecurity_vulnerable';

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI is not set. Add it to .env in the project root.');
  process.exit(1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: 'visiospark-vuln-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax'
    }
  })
);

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

// Redirect root to /login before static middleware
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Serve compiled React + Vite frontend
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// V1 - NoSQL Injection: directly passes req.body.username and req.body.password without type casting
app.post('/api/login', async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.body.username,
      $or: [{ password: req.body.password }, { passwordHash: req.body.password }]
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const normalized = normalizeUser(user);
    req.session.userId = user._id;
    req.session.numericId = normalized.id;
    req.session.username = normalized.username;
    req.session.role = normalized.role;

    return res.status(200).json({
      message: 'Login successful',
      user: normalized
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// V2 - Auth Bypass: authenticates solely by username without verifying password
app.post('/api/quick-login', async (req, res) => {
  try {
    if (!req.body || req.body.username === undefined || req.body.username === '') {
      return res.status(400).json({ error: 'Username is required' });
    }

    const user = await User.findOne({ username: String(req.body.username) });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    const normalized = normalizeUser(user);
    req.session.userId = user._id;
    req.session.numericId = normalized.id;
    req.session.username = normalized.username;
    req.session.role = normalized.role;

    return res.status(200).json({
      message: 'Quick login successful',
      user: normalized
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Dashboard API: requires active session
app.get('/api/dashboard', async (req, res) => {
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
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// V3 - Privilege Escalation: trusts req.query.role over req.session.role
app.get('/api/admin', (req, res) => {
  const effectiveRole = req.query.role || req.session.role;

  if (effectiveRole === 'admin') {
    return res.status(200).json({
      status: 'ADMIN_PANEL_ACCESS_GRANTED',
      message: 'ADMIN_PANEL_ACCESS_GRANTED',
      effectiveRole,
      username: (req.session && req.session.username) || 'anonymous'
    });
  }

  return res.status(403).json({
    error: 'Forbidden: admin role required',
    effectiveRole: effectiveRole || null
  });
});

// V4 - IDOR: requires active session, fetches any profile by numeric ID without ownership check
app.get('/api/profile/:id', async (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const numericId = Number(req.params.id);
    if (Number.isNaN(numericId)) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }

    const user = await User.findOne({
      $or: [{ id: numericId }, { employeeId: numericId }]
    });
    if (!user) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const normalized = normalizeUser(user);
    return res.status(200).json({
      marker: `PROFILE_DATA_ID_${normalized.id}`,
      ...normalized
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// V5 - Reflected XSS (API endpoint)
app.get('/api/search', async (req, res) => {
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
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// V5 - Reflected XSS (Raw HTTP HTML reflection endpoint)
app.get('/search-raw', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  res.status(200).type('text/html').send(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Raw Search - AegisCorp</title>
</head>
<body>
  <h1>Directory Search (Raw)</h1>
  <div id="search-output">Search query: ${q}</div>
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

mongoose
  .connect(MONGODB_URI, { dbName: DB_NAME })
  .then(() => {
    console.log(`Connected to MongoDB Atlas database: ${DB_NAME}`);
    app.listen(PORT, HOST, () => {
      console.log(`Vulnerable app listening on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
