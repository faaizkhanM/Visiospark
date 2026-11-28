# DATABASE DESIGN — VisioWeb Security Demo

> **Project:** VisioWeb Web-Security Assessment  
> **Author:** VisioWeb Team  
> **Version:** 1.0  
> **Date:** 2026-11-28  
> **Atlas Cluster:** `cluster0.ruvhiqt.mongodb.net`

---

## 1. Overview

The project uses **MongoDB Atlas** (shared M0 cluster) to demonstrate the security contrast between:

| Label | Database name | Password storage | Purpose |
|-------|--------------|-----------------|---------|
| **V1 – Vulnerable** | `websecurity_vulnerable` | Plaintext | Demonstrates insecure practices |
| **V2 – Fixed** | `websecurity_fixed` | bcrypt (12 rounds) | Demonstrates secure practices |

Both databases live on the same Atlas cluster and share identical schema; only the password-storage strategy differs — which is precisely the vulnerability being studied.

---

## 2. Architecture Diagram

```
┌──────────────────────────────────────────────────────────┐
│               MongoDB Atlas – cluster0.ruvhiqt           │
│                                                          │
│  ┌─────────────────────────┐  ┌────────────────────────┐ │
│  │  websecurity_vulnerable │  │   websecurity_fixed    │ │
│  │  ─────────────────────  │  │  ───────────────────── │ │
│  │  users (3 docs)         │  │  users (3 docs)        │ │
│  │  password: "Alice@123"  │  │  password: $2b$12$…   │ │
│  │  [PLAINTEXT ⚠️]         │  │  [BCRYPT ✅]           │ │
│  └─────────────────────────┘  └────────────────────────┘ │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  security_test_results  (shared collection)        │  │
│  │  security_audit_logs    (shared collection)        │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

---

## 3. Collections

### 3.1 `users`

Stores user accounts for authentication testing.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `_id` | ObjectId | auto | MongoDB primary key |
| `username` | String | ✅ | Unique, lowercase, trimmed |
| `email` | String | ✅ | Unique, lowercase, regex-validated |
| `password` | String | ✅ | Plaintext (V1) or `$2b$` bcrypt hash (V2) |
| `role` | String | — | `"user"` or `"admin"`, default `"user"` |
| `isActive` | Boolean | — | default `true` |
| `lastLogin` | Date | — | Updated on successful auth |
| `loginAttempts` | Number | — | Brute-force counter |
| `lockedUntil` | Date | — | Account lock expiry |
| `createdAt` | Date | auto | Mongoose timestamps |
| `updatedAt` | Date | auto | Mongoose timestamps |

**Indexes:** `username` (unique), `email` (unique)

#### Seed Data

| Username | Email | Role | V1 Password | V2 Password |
|----------|-------|------|------------|------------|
| `alice` | alice@example.com | user | `Alice@123` | `$2b$12$…` |
| `bob` | bob@example.com | user | `Bob@123` | `$2b$12$…` |
| `admin` | admin@example.com | admin | `Admin@123` | `$2b$12$…` |

---

### 3.2 `security_test_results`

Immutable record of each automated security test run.

| Field | Type | Notes |
|-------|------|-------|
| `testName` | String | Human-readable test label |
| `testCategory` | String | Enum: `authentication`, `password-storage`, `xss`, `csrf`, … |
| `version` | String | `"V1-vulnerable"` or `"V2-fixed"` |
| `status` | String | `pass` / `fail` / `skip` / `error` |
| `severity` | String | `critical` / `high` / `medium` / `low` / `info` |
| `description` | String | What was tested |
| `evidence` | String | Screenshot path or base64 |
| `duration` | Number | Milliseconds |
| `runAt` | Date | When the test ran |
| `runBy` | String | Actor (`"automated"`, tester name) |

**Indexes:** `(testCategory, version)`, `status`

---

### 3.3 `security_audit_logs`

Append-only audit trail — never modified after insertion.

| Field | Type | Notes |
|-------|------|-------|
| `eventType` | String | `login-success`, `login-failure`, `seed-operation`, … |
| `actor` | String | Username or `"system"` |
| `target` | String | Affected resource |
| `ipAddress` | String | default `127.0.0.1` |
| `database` | String | Which DB was affected |
| `details` | Mixed | Arbitrary extra context |
| `outcome` | String | `success` / `failure` / `warning` |

**Indexes:** `(eventType, createdAt desc)`, `actor`

---

## 4. Security Design Decisions

### 4.1 V1 (Vulnerable) — Intentional Anti-Patterns

- **Plaintext storage:** Passwords written to Atlas exactly as provided.
- **No hashing:** A compromised database immediately exposes all credentials.
- **Purpose:** Educational — demonstrates CWE-256 "Unprotected Storage of Credentials".

### 4.2 V2 (Fixed) — Secure Defaults

- **bcrypt** with **12 salt rounds** (~300 ms per hash on modern hardware).
- Hashes are unique per password (bcrypt embeds a 128-bit salt).
- Increasing rounds to 14+ recommended for production systems.
- Uses `bcrypt.compare()` — constant-time — to prevent timing attacks.

### 4.3 Connection Security

- TLS enforced by Atlas (`mongodb+srv://` scheme).
- Credentials kept in `database/.env` — **never committed to version control**.
- Atlas IP-allowlist and DB-user SCRAM authentication active.

---

## 5. File Structure

```
database/
├── .env                        ← Atlas URIs & secrets (gitignored)
├── package.json
├── config/
│   └── db.js                   ← Mongoose connect/disconnect helpers
├── models/
│   ├── User.js                 ← User schema (supports both modes)
│   ├── SecurityTestResult.js  ← Test-run records
│   └── SecurityAuditLog.js    ← Append-only audit trail
├── utils/
│   └── hashPassword.js        ← bcrypt helpers
├── scripts/
│   ├── seed.js                ← Populates both Atlas databases
│   ├── verify.js              ← Validates stored data
│   └── compare.js             ← Side-by-side security view
└── tests/
    └── db.test.js             ← Jest suite (22 tests)
```
