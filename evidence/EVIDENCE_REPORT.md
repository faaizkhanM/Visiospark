# Visio Spark 2026 — Build, Break & Secure: Vulnerability Evidence Report

| Item | Value |
|---|---|
| Target (portal) | `http://127.0.0.1:5000` (vulnerable_app, then fixed_app, run one after the other) |
| Testing tool | `http://127.0.0.1:5001` (pentest_tool, "Vanguard Web Security Scanner") |
| Database | Local MongoDB `127.0.0.1:27017` (synthetic data only) |
| Test date | 28 Nov 2026 |
| Dummy accounts | `alice` (user, id 1), `bob` (user, id 2), `admin` (admin, id 3). Competition-only passwords are listed in README.md and not repeated here. |
| Browser | Google Chrome (screenshots taken from the live running apps) |
| Tool exports | [tool_report.html](tool_report.html) (printable, before + after sections), [tool_report.json](tool_report.json), [tool_report.csv](tool_report.csv) |
| Raw HTTP captures | [before/http_log.json](screenshots/before/http_log.json), [after/http_log.json](screenshots/after/http_log.json), [after/http_log_v2_extra.json](screenshots/after/http_log_v2_extra.json) |

Session cookies and real passwords are not included anywhere in this report. The tool replaces `Set-Cookie`/`Cookie` values and seeded passwords with `[REDACTED]` before it stores or exports anything.

**Note on technology:** This implementation uses Node.js/Express, React and MongoDB instead of Flask and SQLite. V1 is therefore a **NoSQL operator injection** into a MongoDB query. It is the same class of flaw as SQL injection: user-supplied values are combined into the database query structure.

---

## 0. Testing-tool results summary

| Test | Before fix (vulnerable_app) | After fix (fixed_app) |
|---|---|---|
| V1 Injection — `POST /api/login` | **VULNERABLE** | NOT VULNERABLE |
| V2 Auth bypass — `POST /api/quick-login` | **VULNERABLE** | NOT VULNERABLE |
| V3 Privilege escalation — `GET /api/admin` | **VULNERABLE** | NOT VULNERABLE |
| V4 IDOR — `GET /api/profile/:id` | **VULNERABLE** | NOT VULNERABLE |
| V5 Reflected XSS — `GET /search-raw`, `/search` | **VULNERABLE** | NOT VULNERABLE |

| Before fix | After fix |
|---|---|
| ![](screenshots/before/T1_tool_results.png) | ![](screenshots/after/T1_tool_results.png) |

Expanded evidence panels: [before](screenshots/before/T2_tool_evidence_expanded.png) · [after](screenshots/after/T2_tool_evidence_expanded.png). Printable HTML report: [before run](screenshots/before/T3_tool_html_report.png) · [before + after runs](screenshots/after/T3_tool_html_report.png).

**How the tool decides.** It does not treat HTTP 200 alone as a finding. Every request has a 5-second timeout, never follows redirects and only uses fixed portal routes. Each check runs in a fresh session.
- **V1/V2:** First sends a baseline failed login and checks that it gets no session. Then sends the test input and confirms the identity with `GET /api/dashboard` (`LOGGED_IN_USER_MARKER`). A legitimate credential pair is reported as INCONCLUSIVE, not VULNERABLE.
- **V3:** Compares the normal `GET /api/admin` (expects 403) with the changed role value. Looks for `ADMIN_PANEL_ACCESS_GRANTED`.
- **V4:** Reads User A's own profile first, then User B's. Looks for User B's unique `PROFILE_DATA_ID_<n>` and username.
- **V5:** Checks whether the marker comes back raw or HTML-escaped. Execution is confirmed manually in the browser (see the V5 section).
- **Errors:** A timeout, an invalid input or a missing user gives INCONCLUSIVE/ERROR, never a finding.

---

## 1. Baseline (secure-workflow) checks — §8

| Check | Vulnerable app | Fixed app |
|---|---|---|
| Login page (`GET /` → 302 `/login`) | [00](screenshots/before/00_login_page.png) | [00](screenshots/after/00_login_page.png) |
| Wrong password is rejected (HTTP 401) | [01](screenshots/before/01_invalid_login_rejected.png) | [01](screenshots/after/01_invalid_login_rejected.png) |
| Valid login reaches the dashboard and shows `LOGGED_IN_USER_MARKER` | [02](screenshots/before/02_valid_login_dashboard_alice.png) | [02](screenshots/after/02_valid_login_dashboard_alice.png) |
| Standard user opening `/admin` normally is denied (HTTP 403) | [03](screenshots/before/03_alice_admin_denied_normal.png) | [03](screenshots/after/03_alice_admin_denied_normal.png) |
| User can open their own profile | [04](screenshots/before/04_alice_own_profile.png) | [04](screenshots/after/04_alice_own_profile.png) |
| Genuine admin reaches the admin panel | [05](screenshots/before/05_genuine_admin_panel.png) | [05](screenshots/after/05_genuine_admin_panel.png) |
| Admin can open any profile | [06](screenshots/before/06_admin_views_profile_2.png) | [06](screenshots/after/06_admin_views_profile_2.png) |

---

## V1 — Injection in the normal login

| Field | Record |
|---|---|
| **Finding / route** | V1 · `POST /api/login` (also `POST /login`) · JSON body · no valid account needed |
| **Test input** | `{"username":{"$ne":null},"password":{"$ne":null}}` |
| **Expected (secure)** | Login fails and no authenticated session is created |
| **Before fix: observed** | HTTP 200 and a session is issued. `GET /api/dashboard` returns `LOGGED_IN_USER_MARKER` as **admin (role=admin, id=3)**. The baseline wrong-password login correctly returned 401. |
| **Before fix: evidence** | ![](screenshots/before/V1_dashboard_after_injection.png) <br> Tool: [T2 before](screenshots/before/T2_tool_evidence_expanded.png). Raw HTTP: `http_log.json` (scenario "V1"). |
| **Root cause** | `vulnerable_app/server.js`, `POST /api/login`: `User.findOne({ username: req.body.username, $or:[{password: req.body.password}, …] })`. The values from the request body are placed directly into the query, so the object `{"$ne":null}` becomes the MongoDB operator "not equal to null". That matches the first user without any credentials. Passwords are also stored in plaintext. |
| **Remediation** | `fixed_app/server.js` → `authenticateCredentials()` (line 48). Rejects any username or password that is not a string (HTTP 400). Looks up the user by `username` only. Checks the password with `bcrypt.compare()` against a bcrypt hash (line 69). `fixed_app/seed.js` stores bcrypt hashes (10 rounds). |
| **After fix: observed** | Same input → HTTP 400 `Invalid input: username must be a string`. No cookie; the dashboard returns 401 "Authentication required". |
| **After fix: evidence** | ![](screenshots/after/V1_dashboard_after_injection.png) <br> Tool: [T1 after](screenshots/after/T1_tool_results.png) (V1 = NOT VULNERABLE). |
| **Regression** | A valid login still works: [after/02](screenshots/after/02_valid_login_dashboard_alice.png). |

---

## V2 — Authentication bypass (quick-login)

| Field | Record |
|---|---|
| **Finding / route** | V2 · `POST /api/quick-login` (also `POST /quick-login`) · accounts `bob` and `alice` |
| **Test input** | `{"username":"bob"}` (password omitted). Also tested `{"username":"admin","password":"nope"}`. |
| **Expected (secure)** | A missing or wrong password cannot create a session |
| **Before fix: observed** | The quick-login form has no password field. Submitting `bob` gives HTTP 200, and the dashboard shows **Bob Vance, role user, `LOGGED_IN_USER_MARKER`**. A wrong password for `admin` also logs in (curl, HTTP 200). No injection is involved. |
| **Before fix: evidence** | Form: ![](screenshots/before/V2_quicklogin_form_no_password.png) Result: ![](screenshots/before/V2_dashboard_check.png) |
| **Root cause** | `vulnerable_app/server.js`, `POST /api/quick-login` runs `User.findOne({ username })` and creates the session without checking the password. |
| **Remediation** | `fixed_app/server.js` line 109: quick-login now calls the same `authenticateCredentials()` as the normal login (string checks + `bcrypt.compare`). |
| **After fix: observed** | No password → HTTP 401 `Username and password are required`. Wrong password → HTTP 401 `Invalid username or password`. The dashboard then returns 401 (no session). |
| **After fix: evidence** | ![](screenshots/after/V2_wrong_password_rejected.png) ![](screenshots/after/V2_dashboard_check_no_session.png) <br> Raw HTTP: [http_log_v2_extra.json](screenshots/after/http_log_v2_extra.json). The no-password request was sent directly, because the fixed form's `required` attribute would block it in the browser. |
| **Regression** | The correct password still works: ![](screenshots/after/V2_regression_correct_password_works.png) |

---

## V3 — Privilege escalation via URL role

| Field | Record |
|---|---|
| **Finding / route** | V3 · `GET /api/admin?role=admin` (SPA page `/admin?role=admin`) · signed in as standard user `alice` |
| **Test input** | Query parameter `role=admin` |
| **Expected (secure)** | Standard user is denied (403) whatever the client sends |
| **Before fix: observed** | Without the parameter: 403 `effectiveRole:"user"`. With `?role=admin`: HTTP 200, the page shows **`ADMIN_PANEL_ACCESS_GRANTED`** and `EFFECTIVE_ROLE: admin • OPERATOR: alice`. |
| **Before fix: evidence** | Denied: ![](screenshots/before/V3_admin_normal_denied.png) Escalated: ![](screenshots/before/V3_admin_with_role_param.png) |
| **Root cause** | `vulnerable_app/server.js` line 136: `const effectiveRole = req.query.role \|\| req.session.role;` lets the client choose its own role. |
| **Remediation** | `fixed_app/server.js` line 143: ignores `req.query.role` and `req.body.role`. Loads the user from the session (`User.findById(req.session.userId)`) and allows access only if that stored user has `role === 'admin'`. |
| **After fix: observed** | `?role=admin` → HTTP 403 `Forbidden: admin role required`. |
| **After fix: evidence** | ![](screenshots/after/V3_admin_with_role_param.png) |
| **Regression** | The genuine admin still reaches the panel: [after/05](screenshots/after/05_genuine_admin_panel.png). |

---

## V4 — IDOR / broken access control on profiles

| Field | Record |
|---|---|
| **Finding / route** | V4 · `GET /api/profile/2` (page `/profile/2`) · User A = `alice` (id 1), User B = `bob` (id 2) |
| **Test input** | Profile ID `2` |
| **Expected (secure)** | Alice can open only profile 1; profile 2 returns 403 |
| **Before fix: observed** | Own profile 1 → 200. Profile 2 → HTTP 200 with **`PROFILE_DATA_ID_2`, Bob Vance, bob@corp.local**. |
| **Before fix: evidence** | Own: ![](screenshots/before/V4_alice_own_profile_1.png) Other: ![](screenshots/before/V4_alice_requests_profile_2.png) |
| **Root cause** | `vulnerable_app/server.js` line 154 checks that the user is logged in but never checks who owns the requested profile. |
| **Remediation** | `fixed_app/server.js` line 182: `if (currentUser.id !== targetId && currentUser.role !== 'admin') → 403`. The current user is loaded from the session on every request. |
| **After fix: observed** | Profile 2 → HTTP 403 `Forbidden: you may only view your own profile`. |
| **After fix: evidence** | ![](screenshots/after/V4_alice_requests_profile_2.png) |
| **Regression** | Own profile still loads ([after/V4_alice_own_profile_1](screenshots/after/V4_alice_own_profile_1.png)). An admin can still open profile 2 ([after/06](screenshots/after/06_admin_views_profile_2.png)). |

---

## V5 — Reflected XSS in search

| Field | Record |
|---|---|
| **Finding / route** | V5 · `GET /search?q=` (React page) and `GET /search-raw?q=` (server-rendered HTML) · signed in as `alice` |
| **Test input** | Harmless local marker: `<img src=x onerror="document.body.insertAdjacentHTML('afterbegin','<div id=vsxss …>VS_XSS_EXECUTED (harmless local marker)</div>')">`. The tool's default input is `<script>alert(1)</script>`. Plain-markup marker: `<b id=vsmark style=color:red>VS_MARKER</b>`. |
| **Expected (secure)** | The marker is shown as text and nothing runs |
| **Before fix: observed** | **The script ran in the browser:** the yellow `VS_XSS_EXECUTED` banner was added to the page on both `/search` and `/search-raw` (`#vsxss` element present = true). The bold marker was rendered as red bold HTML. No cookies were read and no external host was contacted. |
| **Before fix: evidence** | ![](screenshots/before/V5_search_page_marker.png) ![](screenshots/before/V5_search_raw_marker.png) ![](screenshots/before/V5_search_raw_bold_marker.png) |
| **Root cause** | `vulnerable_app/client/src/pages/SearchPage.jsx` uses `dangerouslySetInnerHTML={{ __html: q }}`. `vulnerable_app/server.js` line 214 inserts `${q}` into the HTML response without escaping it. |
| **Remediation** | `fixed_app/client/src/pages/SearchPage.jsx` renders `{q}` as JSX text, which React escapes. `fixed_app/server.js` line 226 passes the query through `escapeHtml(q)` (`& < > " '`). |
| **After fix: observed** | The marker appears as literal text. The response contains `&lt;img …&gt;`, and the `#vsxss` element does not exist (false). |
| **After fix: evidence** | ![](screenshots/after/V5_search_page_marker.png) ![](screenshots/after/V5_search_raw_marker.png) |
| **Regression** | Search still works and reflects the query as text. |

---

## 2. Manual DevTools / Burp confirmation (§8, at least one case)

> **TO DO by the team (needs a person at the browser):** Open Chrome DevTools → **Network** tab, log in as alice, then visit `http://127.0.0.1:5000/admin?role=admin` (V3) on the vulnerable app. Click the `api/admin?role=admin` request and take a screenshot showing the **Headers** (Request URL, Status 200) and **Response** (`ADMIN_PANEL_ACCESS_GRANTED`). Save it as `screenshots/manual/devtools_V3_before.png`. Repeat on the fixed app (Status 403) and save it as `devtools_V3_after.png`. Blank the `Cookie` header in the screenshot.
>
> The browser-captured request/response pairs in `http_log.json` were recorded during the screenshot runs, but the brief asks for a DevTools or Burp view.

---

## 3. Additional hardening in fixed_app
- Session secret comes from `SESSION_SECRET`, or is generated randomly with `crypto.randomBytes(32)` (line 21). There is no hard-coded secret.
- `app.set('env','production')` and a global error handler stop stack traces from leaking. Malformed JSON returns `400 {"error":"Invalid JSON payload"}`. `x-powered-by` is disabled.
- `httpOnly` and `sameSite=lax` session cookie.

## 4. Known limitations
- Passing these five tests does **not** make the application production-secure. There is no CSRF token, rate limiting or account lockout, no HTTPS (so `cookie.secure` is off), and sessions use the in-memory store.
- Implemented in Node/Express/React/MongoDB rather than the brief's Flask/SQLite. V1 demonstrates NoSQL rather than SQL injection.
