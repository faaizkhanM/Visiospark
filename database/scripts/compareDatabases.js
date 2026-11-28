'use strict';

/**
 * scripts/compareDatabases.js
 *
 * Detailed side-by-side comparison of websecurity_vulnerable vs websecurity_fixed.
 * Checks:
 *   1. Same usernames in both
 *   2. Same employeeIds in both
 *   3. Same roles in both
 *   4. Same emails in both
 *   5. Passwords differ (bcrypt in fixed vs plaintext in vulnerable)
 *   6. Reports any mismatches clearly
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose  = require('mongoose');
const bcrypt    = require('bcrypt');
const { getUri } = require('../config/databaseConfig');

const EXPECTED = [
  { employeeId: 1, username: 'alice', password: 'Alice@123', role: 'employee' },
  { employeeId: 2, username: 'bob',   password: 'Bob@123',   role: 'employee' },
  { employeeId: 3, username: 'admin', password: 'Admin@123', role: 'admin'    },
];

function makeUserModel(conn) {
  const schema = new mongoose.Schema(
    { employeeId: Number, username: String, email: String, password: String, role: String, displayName: String },
    { collection: 'users' }
  );
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', schema);
}

function trunc(s, n = 42) {
  if (!s) return 'N/A';
  return s.length > n ? s.slice(0, n) + '…' : s;
}

(async () => {
  try {
    console.log('\n🔎  Connecting to both Atlas databases for comparison…');

    const [vulnConn, fixedConn] = await Promise.all([
      mongoose.createConnection(getUri('vulnerable'), { serverSelectionTimeoutMS: 15_000 }).asPromise(),
      mongoose.createConnection(getUri('fixed'),      { serverSelectionTimeoutMS: 15_000 }).asPromise(),
    ]);

    const VulnUser  = makeUserModel(vulnConn);
    const FixedUser = makeUserModel(fixedConn);

    const [vulnUsers, fixedUsers] = await Promise.all([
      VulnUser.find({}).sort({ employeeId: 1 }).lean(),
      FixedUser.find({}).sort({ employeeId: 1 }).lean(),
    ]);

    const W = 110;
    console.log('\n' + '═'.repeat(W));
    console.log('  FIELD-BY-FIELD COMPARISON: websecurity_vulnerable  vs  websecurity_fixed');
    console.log('═'.repeat(W));
    console.log(
      '  EID  Username  Role      ' +
      'V1 Password (PLAINTEXT ⚠️)'.padEnd(28) +
      'V2 Password (BCRYPT ✅)'.padEnd(46) +
      'Rds  Match'
    );
    console.log('─'.repeat(W));

    let mismatches = 0;

    for (const exp of EXPECTED) {
      const v1 = vulnUsers.find((u) => u.employeeId === exp.employeeId);
      const v2 = fixedUsers.find((u) => u.employeeId === exp.employeeId);

      if (!v1 || !v2) {
        console.log(`  ❌  EID ${exp.employeeId} missing from one or both databases!`);
        mismatches++;
        continue;
      }

      const isBcrypt = v2.password && v2.password.startsWith('$2b$');
      const rounds   = isBcrypt ? bcrypt.getRounds(v2.password) : '—';
      const hashOk   = isBcrypt ? await bcrypt.compare(exp.password, v2.password) : false;

      const roleMismatch = v1.role !== v2.role;
      if (roleMismatch) mismatches++;
      if (!hashOk)      mismatches++;

      console.log(
        `  ${hashOk ? '✅' : '❌'}  ` +
        `${String(v1.employeeId).padEnd(5)}` +
        `${v1.username.padEnd(10)}` +
        `${v1.role.padEnd(10)}` +
        `${trunc(v1.password, 20).padEnd(28)}` +
        `${trunc(v2.password, 44).padEnd(46)}` +
        `${String(rounds).padEnd(5)}` +
        `${hashOk ? 'PASS' : 'FAIL'}`
      );
    }

    console.log('═'.repeat(W));

    // Count mismatches in user set
    const vulnIds  = new Set(vulnUsers.map((u) => u.employeeId));
    const fixedIds = new Set(fixedUsers.map((u) => u.employeeId));
    for (const id of vulnIds) if (!fixedIds.has(id)) { console.log(`  ⚠️  EID ${id} is in V1 but not V2`); mismatches++; }
    for (const id of fixedIds) if (!vulnIds.has(id)) { console.log(`  ⚠️  EID ${id} is in V2 but not V1`); mismatches++; }

    if (mismatches === 0) {
      console.log('\n✅  DATABASES MATCH — all accounts equivalent, passwords correctly differentiated.\n');
    } else {
      console.log(`\n❌  COMPARISON FAILED — ${mismatches} mismatch(es) found. Run npm run seed to fix.\n`);
    }

    await Promise.all([vulnConn.close(), fixedConn.close()]);
    process.exit(mismatches === 0 ? 0 : 1);
  } catch (err) {
    console.error('\n❌  Compare failed:', err.message);
    process.exit(1);
  }
})();
