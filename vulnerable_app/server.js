const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const path = require('path');
const User = require('./models/User');

const app = express();
const PORT = 5000;
const HOST = '127.0.0.1';
const MONGO_URI = 'mongodb://127.0.0.1:27017/visiospark_vuln';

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
      password: req.body.password
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    req.session.userId = user._id;
    req.session.numericId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;

    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        display_name: user.display_name,
        email: user.email
      }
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

    req.session.userId = user._id;
    req.session.numericId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;

    return res.status(200).json({
      message: 'Quick login successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        display_name: user.display_name,
        email: user.email
      }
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

    return res.status(200).json({
      marker: 'LOGGED_IN_USER_MARKER',
      id: user.id,
      username: user.username,
      role: user.role,
      display_name: user.display_name,
      email: user.email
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

    const user = await User.findOne({ id: numericId });
    if (!user) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    return res.status(200).json({
      marker: `PROFILE_DATA_ID_${user.id}`,
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// V5 - Reflected XSS (API endpoint)
app.get('/api/search', async (req, res) => {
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
  <title>Raw Search - VisioSpark</title>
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
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB:', MONGO_URI);
    app.listen(PORT, HOST, () => {
      console.log(`Vulnerable app listening on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
