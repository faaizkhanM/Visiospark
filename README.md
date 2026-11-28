# Visio Spark 2026 — Build, Break & Secure

MERN security engineering lab structured across four directories:

- `vulnerable_app/` — Intentionally vulnerable single-port MERN application (`http://127.0.0.1:5000`, MongoDB `mongodb://127.0.0.1:27017/visiospark_vuln`) containing vulnerabilities **V1–V5**.
- `fixed_app/` — Hardened single-port MERN application (`http://127.0.0.1:5000`, MongoDB `mongodb://127.0.0.1:27017/visiospark_fixed`) with complete security remediations for **V1–V5** and server/session hardening.
- `pentest_tool/` — Automated verification / exploit scripts (upcoming phase).
- `evidence/` — Captured verification artifacts (upcoming phase).

---

## Setup & Seed Commands

Prerequisites: Node.js, npm, and a running local MongoDB instance on `127.0.0.1:27017`.

### Running `vulnerable_app`

```bash
cd vulnerable_app
npm install
npm --prefix client install
npm --prefix client run build
node seed.js
node server.js
```

### Running `fixed_app`

```bash
cd fixed_app
npm install
npm --prefix client install
npm --prefix client run build
node seed.js
node server.js
```

Both apps listen on `http://127.0.0.1:5000` (run only one at a time) and redirect `GET /` to `/login`.

---

## Seeded Dummy Credentials

| ID | Username | Password | Role | Display Name | Email |
|---:|---|---|---|---|---|
| 1 | `alice` | `alice123` | `user` | Alice Mercer | `alice@corp.local` |
| 2 | `bob` | `bob123` | `user` | Bob Vance | `bob@corp.local` |
| 3 | `admin` | `admin123` | `admin` | System Administrator | `admin@corp.local` |

- `vulnerable_app/seed.js` stores plaintext passwords in `visiospark_vuln`.
- `fixed_app/seed.js` hashes passwords with `bcryptjs` (10 salt rounds) in `visiospark_fixed`.

---

## V1–V5 Test Inputs & Expected Behavior

### V1 — NoSQL Injection (`POST /api/login`, `/login`)
- **Exploit Payload:**
  ```json
  { "username": { "$ne": null }, "password": { "$ne": null } }
  ```
- `vulnerable_app`: Returns `200 OK` and creates a session without valid credentials.
- `fixed_app`: Returns `400 Bad Request` (rejects non-string operator objects); legitimate credentials validate via `bcrypt.compare()`.

### V2 — Authentication Bypass (`POST /api/quick-login`, `/quick-login`)
- **Exploit Payload:**
  ```json
  { "username": "alice" }
  ```
- `vulnerable_app`: Returns `200 OK` and creates a session without checking a password.
- `fixed_app`: Returns `401 Unauthorized` on missing or incorrect passwords; enforces the same string validation and `bcrypt.compare()` check as `/api/login`.

### V3 — Privilege Escalation (`GET /api/admin`, `/admin`)
- **Exploit Input (while logged in as `alice` or `bob`):**
  `GET /api/admin?role=admin`
- `vulnerable_app`: Trusts `req.query.role` and returns `200 OK` with `ADMIN_PANEL_ACCESS_GRANTED`.
- `fixed_app`: Ignores `req.query.role` and `req.body.role`, looks up `req.session.userId` in MongoDB, and returns `403 Forbidden` unless `user.role === 'admin'`.

### V4 — Insecure Direct Object Reference / IDOR (`GET /api/profile/:id`, `/profile/:id`)
- **Exploit Input (while logged in as `bob`, `id: 2`):**
  `GET /api/profile/1` or `GET /api/profile/3`
- `vulnerable_app`: Returns `200 OK` with `PROFILE_DATA_ID_1` / `PROFILE_DATA_ID_3` without checking ownership.
- `fixed_app`: Verifies `currentUser.id === Number(req.params.id) || currentUser.role === 'admin'` from MongoDB and returns `403 Forbidden` for unauthorized cross-user access.

### V5 — Reflected XSS (`GET /search?q=...`, `GET /search-raw?q=...`)
- **Exploit Payload:**
  `<script>alert(1)</script>` or `<img src=x onerror=alert(1)>`
- `vulnerable_app`: `/search` injects `q` via `dangerouslySetInnerHTML`, and `/search-raw` reflects unescaped `q` into HTML.
- `fixed_app`: `/search` renders `{q}` via standard React JSX text escaping, and `/search-raw` HTML-escapes `<`, `>`, `&`, `"`, and `'`.

---

## Known Limitations (`fixed_app`)
- **Session Store:** Uses Express's default in-memory `MemoryStore` for `express-session`; sessions are cleared on server restart and are not shared across multiple worker processes (a production deployment should use `connect-mongo` or Redis).
- **Transport Security:** Runs over HTTP (`http://127.0.0.1:5000`) for local lab testing, so `cookie.secure` is omitted; HTTPS termination and `cookie.secure: true` should be enabled in production.
- **Session Secret Ephemerality:** If `SESSION_SECRET` is not set in the environment, `crypto.randomBytes(32)` generates a fresh secret on each startup, invalidating prior cookies across restarts.
- **Rate Limiting & CSRF:** Login rate limiting/account lockout and CSRF tokens are not included in this lab scope (`sameSite: 'lax'` provides baseline CSRF mitigation for top-level/subresource requests).
