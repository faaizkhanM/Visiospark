# DATABASE INTEGRATION ANALYSIS — VisioWeb

> **Date:** 2026-11-28  
> **Scope:** Workspace inspection & backend compatibility analysis

---

## 1. Workspace Inspection Findings

A full inspection of `D:\Uni\VisioWeb` was performed. At the time of inspection:
- **No partner frontend or backend application files** (`server.js`, `app.js`, Express routes, controllers, or React `src/`) were present in `D:\Uni\VisioWeb`.
- Only the `database/` and `evidence/` directories created during database setup exist in the workspace.

Because the partner's backend code is not yet in the workspace, exact Express route implementations and controller property expectations could not be inspected directly. Per project guidelines, no frontend or backend code was invented or recreated.

---

## 2. Expected Contract Based on Competition Specification

| Requirement | Database Implementation | Notes |
|---|---|---|
| Logical user structure `users(id, username, password, role, display_name, email)` | [`models/User.js`](models/User.js) with `employeeId`, `username`, `password`, `role`, `displayName`, `email` | Numeric `employeeId` (`1`, `2`, `3`) preserved for `/profile/1`, `/profile/2`, `/profile/3` |
| Auth password field compatibility | Field named `password` on `User` schema | Allows partner's auth code to query `user.password` without renaming; V1 stores plaintext, V2 stores bcrypt `$2b$12$...` |
| Roles (`employee` / `admin`) | `enum: ['employee', 'admin']` | Matches competition spec (`alice` = `employee`, `bob` = `employee`, `admin` = `admin`) |
| Separate portal databases | `websecurity_vulnerable` & `websecurity_fixed` | Selected via `connectDB('vulnerable')` or `connectDB('fixed')` in [`config/db.js`](config/db.js) |
| Security test persistence (`V1`–`V5`) | [`models/SecurityTestResult.js`](models/SecurityTestResult.js) in `websecurity_testing` | Supports `runId`, `testId`, `vulnerability`, `targetVersion`, `targetRoute`, `httpMethod`, `status`, `evidence`, `testedAt`, `durationMs` |
| Audit logging | [`models/SecurityAuditLog.js`](models/SecurityAuditLog.js) | Append-only sanitized logs (no passwords/tokens/cookies) |

---

## 3. Potential Compatibility Checks When Partner Backend Arrives

Once your partner shares or merges their backend into `D:\Uni\VisioWeb`, verify the following before connecting:
1. **Role string**: Confirm whether their middleware checks `role === 'employee'` or `role === 'user'`.
2. **Password field name**: Confirm whether their login controller reads `user.password` or `user.passwordHash`.
3. **Profile ID field**: Confirm whether `/profile/:id` queries `{ employeeId: Number(req.params.id) }` or `_id`.
4. **Mongoose connection pattern**: If their Express app uses `mongoose.connect(...)` (default connection) instead of `createConnection(...)`, they can pass `getUri('vulnerable')` or `getUri('fixed')` from [`config/databaseConfig.js`](config/databaseConfig.js).

---

## 4. Next Action

Share or place the partner's backend folder in `D:\Uni\VisioWeb` if you want a line-by-line compatibility check against their actual controllers and routes.
