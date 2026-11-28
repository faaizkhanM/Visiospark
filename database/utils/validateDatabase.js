'use strict';

/**
 * utils/validateDatabase.js
 *
 * Runtime data-integrity checker.
 * Returns a structured validation report — does NOT throw.
 * Used by scripts and tests to assert database state.
 */

const bcrypt = require('bcrypt');

const COMPETITION_USERS = [
  { employeeId: 1, username: 'alice', password: 'Alice@123', role: 'employee', email: 'alice@example.test' },
  { employeeId: 2, username: 'bob',   password: 'Bob@123',   role: 'employee', email: 'bob@example.test'   },
  { employeeId: 3, username: 'admin', password: 'Admin@123', role: 'admin',    email: 'admin@example.test' },
];

/**
 * Validate a list of user documents fetched from one portal database.
 *
 * @param {object[]} users        – Array of lean Mongoose documents
 * @param {'plaintext'|'bcrypt'} mode
 * @returns {Promise<{checks: object[], passed: number, failed: number}>}
 */
async function validateUsers(users, mode) {
  const checks = [];

  function check(label, ok, detail) {
    checks.push({ label, ok, detail: detail ?? (ok ? 'PASS' : 'FAIL') });
  }

  check('User count === 3', users.length === 3, `found ${users.length}`);

  for (const exp of COMPETITION_USERS) {
    const u = users.find((x) => x.employeeId === exp.employeeId);

    check(`EID ${exp.employeeId} exists`, !!u);
    if (!u) continue;

    check(`  [${exp.employeeId}] username = ${exp.username}`, u.username === exp.username);
    check(`  [${exp.employeeId}] role = ${exp.role}`,         u.role === exp.role, `stored: ${u.role}`);
    check(`  [${exp.employeeId}] email matches`,              u.email === exp.email, `stored: ${u.email}`);
    check(`  [${exp.employeeId}] displayName present`,        !!u.displayName && u.displayName.trim().length > 0);

    if (mode === 'plaintext') {
      const isPlain = u.password === exp.password;
      const notBcrypt = !u.password.startsWith('$2b$');
      check(`  [${exp.employeeId}] password is PLAINTEXT`, isPlain && notBcrypt, `stored: "${u.password}"`);
    } else {
      const isBcrypt = !!(u.password && u.password.startsWith('$2b$'));
      check(`  [${exp.employeeId}] password is BCRYPT`, isBcrypt, isBcrypt ? '$2b$…' : `"${u.password}"`);
      if (isBcrypt) {
        const rounds = bcrypt.getRounds(u.password);
        check(`  [${exp.employeeId}] rounds >= 10`, rounds >= 10, `rounds=${rounds}`);
        const verifies = await bcrypt.compare(exp.password, u.password);
        check(`  [${exp.employeeId}] hash verifies "${exp.password}"`, verifies);
      }
    }
  }

  // Uniqueness (in-memory check on the fetched set)
  const idSet   = new Set(users.map((u) => u.employeeId));
  const nameSet = new Set(users.map((u) => u.username));
  const mailSet = new Set(users.map((u) => u.email));
  check('employeeIds unique in set',   idSet.size === users.length);
  check('usernames unique in set',     nameSet.size === users.length);
  check('emails unique in set',        mailSet.size === users.length);

  const passed = checks.filter((c) => c.ok).length;
  const failed = checks.filter((c) => !c.ok).length;
  return { checks, passed, failed };
}

/**
 * Print a validation report to stdout.
 */
function printReport(label, report) {
  console.log(`\n  📋  ${label}`);
  for (const c of report.checks) {
    console.log(`    ${c.ok ? '✅' : '❌'}  ${c.label}  ${c.detail ? `[${c.detail}]` : ''}`);
  }
  console.log(`  → Passed: ${report.passed}  Failed: ${report.failed}`);
}

module.exports = { validateUsers, printReport, COMPETITION_USERS };
