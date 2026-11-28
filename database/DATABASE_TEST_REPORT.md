# DATABASE TEST REPORT — VisioWeb Security Demo (v2)

> **Generated:** 2026-11-28  
> **Command:** `npm test` (inside `database/`)  
> **Atlas cluster:** `cluster0.ruvhiqt.mongodb.net`

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Test suites | **5 passed, 5 total** |
| Total tests | **68** |
| Passed | **68 ✅** |
| Failed | **0** |
| Skipped | **0** |
| Total duration | **28.497 s** |

All 68 assertions across all 5 Jest test suites pass against live MongoDB Atlas databases (`websecurity_vulnerable`, `websecurity_fixed`, `websecurity_testing`).

---

## Test Suites Executed

| Suite | Status | Focus |
|-------|--------|-------|
| `tests/db.test.js` | ✅ PASS | V1 plaintext vs V2 bcrypt & cross-DB comparison |
| `tests/userModel.test.js` | ✅ PASS | Required fields (`employeeId`, `username`, `email`, `password`, `displayName`, `role`), `employee`/`admin` enum, length & email validation |
| `tests/seed.test.js` | ✅ PASS | Exact 3 competition users (`alice`, `bob`, `admin`), `employeeId` 1–3, `validateUsers()` checks (22 V1 + 28 V2) |
| `tests/integrity.test.js` | ✅ PASS | `SecurityTestResult` persistence in `websecurity_testing` (`V1`–`V5`), enum rejection, connection failure handling |
| `tests/indexes.test.js` | ✅ PASS | MongoDB `E11000` unique index enforcement on `employeeId`, `username`, `email` |

---

## CLI Verification Scripts

| Script | Result | Details |
|--------|--------|---------|
| `npm run seed` | ✅ PASS | Seeded `alice`, `bob`, `admin` in `websecurity_vulnerable` (plaintext) and `websecurity_fixed` (bcrypt 12 rounds) |
| `npm run indexes` | ✅ PASS | Synced indexes across `websecurity_vulnerable`, `websecurity_fixed`, and `websecurity_testing` |
| `npm run verify` | ✅ PASS | **36/36** checks passed (V1: 16, V2: 19, Testing: 1) |
| `npm run compare` | ✅ PASS | Confirmed equivalent accounts with plaintext vs bcrypt password differentiation |
