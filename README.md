# Visio Spark 2026 — Build, Break & Secure

MERN security engineering lab structured across four directories:

- `vulnerable_app/` — Phase 1: Intentionally vulnerable single-port MERN application (`http://127.0.0.1:5000`, MongoDB `mongodb://127.0.0.1:27017/visiospark_vuln`) containing vulnerabilities V1–V5.
- `fixed_app/` — Hardened application (upcoming phase).
- `pentest_tool/` — Automated verification / exploit scripts (upcoming phase).
- `evidence/` — Captured verification artifacts (upcoming phase).

## Running `vulnerable_app` (Phase 1)

```bash
cd vulnerable_app
npm install
npm --prefix client install
npm --prefix client run build
node seed.js
node server.js
```

Open `http://127.0.0.1:5000` (redirects to `/login`).
