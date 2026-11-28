# DATABASE INTEGRATION GUIDE — VisioWeb

> **For:** Backend developers integrating Atlas into V1 / V2 Node.js apps  
> **Date:** 2026-11-28

---

## 1. Prerequisites

| Requirement | Minimum version |
|-------------|----------------|
| Node.js | 18 LTS |
| npm | 9+ |
| `mongoose` | 8.x |
| `bcrypt` | 5.x |
| `dotenv` | 16.x |

---

## 2. Environment Setup

### 2.1 `.env` file

Create `database/.env` (already committed to this repo; **do not push to GitHub**):

```env
MONGODB_URI_VULNERABLE=mongodb+srv://oyeekhanay_db_user:<password>@cluster0.ruvhiqt.mongodb.net/websecurity_vulnerable?retryWrites=true&w=majority
MONGODB_URI_FIXED=mongodb+srv://oyeekhanay_db_user:<password>@cluster0.ruvhiqt.mongodb.net/websecurity_fixed?retryWrites=true&w=majority
MONGODB_URI=mongodb+srv://oyeekhanay_db_user:<password>@cluster0.ruvhiqt.mongodb.net/websecurity_fixed?retryWrites=true&w=majority
BCRYPT_SALT_ROUNDS=12
NODE_ENV=development
```

Add `database/.env` to `.gitignore`:

```
database/.env
database/node_modules/
```

---

## 3. Connecting to Atlas

### 3.1 Generic connection (uses `MONGODB_URI`)

```js
const { connectDB, disconnectDB } = require('./database/config/db');

async function main() {
  await connectDB();           // connects to websecurity_fixed by default
  // … your code …
  await disconnectDB();
}
```

### 3.2 Explicit URI (choose V1 or V2)

```js
const { connectDB } = require('./database/config/db');
require('dotenv').config({ path: './database/.env' });

// V1 – vulnerable (plaintext passwords)
await connectDB(process.env.MONGODB_URI_VULNERABLE);

// V2 – fixed (bcrypt hashed)
await connectDB(process.env.MONGODB_URI_FIXED);
```

### 3.3 Multiple simultaneous connections (compare scripts)

```js
const mongoose = require('mongoose');

const vulnConn  = await mongoose.createConnection(process.env.MONGODB_URI_VULNERABLE).asPromise();
const fixedConn = await mongoose.createConnection(process.env.MONGODB_URI_FIXED).asPromise();

// Scope models to their connection
const VulnUser  = vulnConn.model('User',  require('./database/models/User').schema);
const FixedUser = fixedConn.model('User', require('./database/models/User').schema);
```

---

## 4. Using the Models

### 4.1 User

```js
const User = require('./database/models/User');

// Create
const user = await User.create({
  username: 'alice',
  email:    'alice@example.com',
  password: hashedPassword,   // plaintext for V1, bcrypt hash for V2
  role:     'user',
});

// Find
const found = await User.findOne({ username: 'alice' }).lean();

// Safe representation (omits password field)
console.log(user.toSafeObject());
```

### 4.2 Password hashing (V2 only)

```js
const { hashPassword, verifyPassword } = require('./database/utils/hashPassword');

// Hash before saving
const hash = await hashPassword('Alice@123');     // returns $2b$12$...

// Verify during login
const ok = await verifyPassword('Alice@123', hash); // true
```

### 4.3 SecurityTestResult

```js
const SecurityTestResult = require('./database/models/SecurityTestResult');

await SecurityTestResult.create({
  testName:     'Plaintext password retrieval',
  testCategory: 'password-storage',
  version:      'V1-vulnerable',
  status:       'fail',
  severity:     'critical',
  description:  'Raw SELECT reveals Alice@123 in websecurity_vulnerable',
  evidence:     'evidence/screenshots/v1_plaintext.png',
});
```

### 4.4 SecurityAuditLog

```js
const SecurityAuditLog = require('./database/models/SecurityAuditLog');

await SecurityAuditLog.create({
  eventType: 'login-failure',
  actor:     'unknown',
  target:    'alice',
  ipAddress: req.ip,
  database:  'websecurity_vulnerable',
  outcome:   'failure',
  details:   { reason: 'wrong password', attempt: 3 },
});
```

---

## 5. Available npm Scripts

Run these inside the `database/` directory:

```bash
cd database

npm run seed       # Populates both Atlas DBs (drops & reseeds)
npm run verify     # Validates data matches expected values
npm run compare    # Prints side-by-side password comparison table
npm test           # Runs 22 Jest tests (all should pass)
npm run test:verbose  # Verbose Jest output
```

---

## 6. V1 vs V2 Integration Patterns

### V1 (Vulnerable app) — plaintext auth

```js
// INSECURE — educational demo only
async function loginV1(username, password) {
  const user = await User.findOne({ username, password }); // direct comparison!
  if (!user) throw new Error('Invalid credentials');
  return user;
}
```

### V2 (Fixed app) — bcrypt auth

```js
const { verifyPassword } = require('./database/utils/hashPassword');

async function loginV2(username, password) {
  const user = await User.findOne({ username });
  if (!user) throw new Error('Invalid credentials');
  const ok = await verifyPassword(password, user.password);
  if (!ok)   throw new Error('Invalid credentials');
  return user;
}
```

> **Note:** V2 returns the same error message for "user not found" and "wrong password" — this prevents username enumeration (CWE-204).

---

## 7. Troubleshooting

| Problem | Likely cause | Fix |
|---------|-------------|-----|
| `MongoServerSelectionError` | IP not allowlisted in Atlas | Add your IP in Atlas → Network Access |
| `Authentication failed` | Wrong DB user/password in `.env` | Check `MONGODB_URI_*` values |
| `Model is not registered` | Multiple connections with same model name | Use per-connection `conn.model()` and guard with `try { conn.deleteModel('User') } catch {}` |
| Test timeout | Atlas cluster asleep (M0 auto-pause) | Trigger a connection; cluster wakes within ~30 s |
| `bcrypt` native build fails | Missing Visual Studio Build Tools | `npm i --ignore-scripts` or install build tools |
