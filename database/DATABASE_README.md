# DATABASE README — VisioWeb (Visio Spark 2026)

Complete MongoDB Atlas database layer for the **Visio Spark 2026 — Hands-on Web Application Security (Build, Break & Secure)** competition.

---

## 1. MongoDB Atlas Configuration

- **Cluster:** `cluster0.ruvhiqt.mongodb.net` (TLS enabled via `mongodb+srv://`)
- **Three Logical Databases on the Same Cluster:**
  1. `websecurity_vulnerable` — Synthetic competition accounts for the intentionally vulnerable V1 employee portal (plaintext passwords for V1 credential storage demo).
  2. `websecurity_fixed` — Equivalent synthetic accounts for the secured V2 employee portal (bcrypt-hashed passwords, 12 salt rounds).
  3. `websecurity_testing` — Security test execution results (`V1`–`V5`) and audit logs.

---

## 2. Connection Setup

1. Copy `.env.example` to `.env` (already configured locally in `database/.env`).
2. Never commit `database/.env` to Git (listed in `database/.gitignore`).
3. Use `config/db.js` and `config/databaseConfig.js`:

```js
const { connectDB, disconnectDB } = require('./config/db');

const vulnConn    = await connectDB('vulnerable');
const fixedConn   = await connectDB('fixed');
const testingConn = await connectDB('testing');
```

---

## 3. Schemas & Collections

### `users` (`models/User.js`)
- `employeeId` (`Number`, required, unique, min `1`) — supports `/profile/1`, `/profile/2`, `/profile/3`
- `username` (`String`, required, unique, lowercase, trimmed, 3–30 chars)
- `email` (`String`, required, unique, lowercase, trimmed, valid email format)
- `password` (`String`, required) — plaintext in `websecurity_vulnerable`, `$2b$12$...` bcrypt hash in `websecurity_fixed`
- `displayName` (`String`, required, trimmed, 2–80 chars)
- `role` (`String`, required, enum `['employee', 'admin']`)
- `isActive`, `lastLogin`, `loginAttempts`, `lockedUntil`, `createdAt`, `updatedAt`

### `security_test_results` (`models/SecurityTestResult.js`)
- `runId`, `testId` (`V1`–`V5`), `vulnerability`, `targetVersion` (`vulnerable` | `fixed`), `targetRoute`, `httpMethod`, `expectedBehavior`, `observedBehavior`, `status` (`VULNERABLE` | `NOT_VULNERABLE` | `INCONCLUSIVE` | `ERROR`), `evidence` (sanitized), `testedAt`, `durationMs`, `testedBy`.

### `security_audit_logs` (`models/SecurityAuditLog.js`)
- `employeeId`, `username`, `action`, `outcome`, `ipAddress`, `userAgent`, `targetRoute`, `portalVersion`, `details` (sanitized), `createdAt`, `updatedAt`.

---

## 4. Indexes

- **`users`**: Unique indexes on `employeeId`, `username`, `email`; non-unique index on `role`.
- **`security_test_results`**: Single-field indexes on `runId`, `testId`, `targetVersion`, `status`, `testedAt`; compound indexes `{ testId: 1, targetVersion: 1, testedAt: -1 }` and `{ runId: 1, status: 1 }`.
- **`security_audit_logs`**: Indexes on `{ createdAt: -1 }`, `{ employeeId: 1, createdAt: -1 }`, `{ action: 1, createdAt: -1 }`, `{ outcome: 1 }`, `{ portalVersion: 1, action: 1 }`.

---

## 5. Commands (`cd database`)

| Command | Description |
|---------|-------------|
| `npm run seed` | Upserts the 3 synthetic accounts into `websecurity_vulnerable` and `websecurity_fixed` and syncs indexes |
| `npm run reset` | Safely deletes only the 3 competition accounts (`employeeId` 1, 2, 3) after typing `RESET` confirmation |
| `npm run verify` | Verifies connections, user counts, roles, passwords/hashes, and unique indexes across all 3 DBs |
| `npm run compare` | Side-by-side comparison of `websecurity_vulnerable` vs `websecurity_fixed` |
| `npm run indexes` | Syncs all indexes across all 3 databases |
| `npm test` | Runs all Jest test suites (`userModel`, `indexes`, `seed`, `integrity`, `db`) |

---

## 6. Synthetic Competition Users

| `employeeId` | `username` | `password` | `role` | `displayName` | `email` |
|---|---|---|---|---|---|
| `1` | `alice` | `Alice@123` | `employee` | `Alice Employee` | `alice@example.test` |
| `2` | `bob` | `Bob@123` | `employee` | `Bob Employee` | `bob@example.test` |
| `3` | `admin` | `Admin@123` | `admin` | `System Administrator` | `admin@example.test` |

---

## 7. Troubleshooting

- **`MongoServerSelectionError`**: Ensure your current IP is allowlisted in Atlas → Network Access.
- **`E11000 duplicate key error`**: Expected when testing duplicate `employeeId`, `username`, or `email`. If an old schema left `null` `employeeId` docs, run `npm run reset` then `npm run seed`.
- **Atlas M0 auto-pause**: Free-tier clusters may take ~10–30s to wake on first connection.
