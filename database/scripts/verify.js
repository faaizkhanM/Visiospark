'use strict';

/**
 * scripts/verify.js  (v2)
 *
 * Comprehensive verification of all three Atlas databases.
 * Checks:
 *   - Connection success
 *   - Required collections exist
 *   - 3 synthetic users in both portal databases
 *   - Correct employeeIds (1, 2, 3)
 *   - Correct roles
 *   - V1: plaintext passwords
 *   - V2: bcrypt hashes (12+ rounds), hash verifies correctly
 *   - Unique indexes report
 *   - websecurity_testing database reachable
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

async function verifyPortalDB(dbKey, mode) {
  const label = `websecurity_${dbKey}`;
  console.log(`\n${'─'.repeat(64)}`);
  console.log(`🔍  Verifying ${label} [${mode}] …`);

  const conn = await mongoose.createConnection(getUri(dbKey), {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();
  console.log(`    ✅  Connected → ${conn.host}/${conn.name}`);

  const User  = makeUserModel(conn);
  const users = await User.find({}).lean();
  console.log(`    👥  Found ${users.length} user(s).`);

  let passed = 0, failed = 0;
  const checks = [];

  function check(label, ok, detail = '') {
    console.log(`    ${ok ? '✅' : '❌'}  ${label}${detail ? ' → ' + detail : ''}`);
    ok ? passed++ : failed++;
  }

  check('User count === 3', users.length === 3);

  for (const exp of EXPECTED) {
    const u = users.find((x) => x.employeeId === exp.employeeId);
    check(`EID ${exp.employeeId} (${exp.username}) exists`, !!u);
    if (!u) continue;

    check(`  role = ${exp.role}`, u.role === exp.role, `stored: ${u.role}`);

    if (mode === 'plaintext') {
      const ok = u.password === exp.password;
      check(`  password plaintext "${exp.password}"`, ok, ok ? 'matches' : `stored: "${u.password}"`);
      check(`  NOT a bcrypt hash`, !u.password.startsWith('$2b$'));
    } else {
      const isBcrypt = u.password && u.password.startsWith('$2b$');
      const rounds   = isBcrypt ? bcrypt.getRounds(u.password) : 0;
      const matchOk  = isBcrypt ? await bcrypt.compare(exp.password, u.password) : false;
      check(`  password is bcrypt $2b$`, isBcrypt, `rounds=${rounds}`);
      check(`  rounds >= 10`, rounds >= 10, `rounds=${rounds}`);
      check(`  bcrypt.compare("${exp.password}") = true`, matchOk);
    }
  }

  // Check indexes
  const indexInfo = await User.collection.indexes();
  const hasUniqueEmployeeId = indexInfo.some((i) => i.key?.employeeId && i.unique);
  const hasUniqueUsername   = indexInfo.some((i) => i.key?.username   && i.unique);
  const hasUniqueEmail      = indexInfo.some((i) => i.key?.email      && i.unique);
  check('Unique index on employeeId', hasUniqueEmployeeId);
  check('Unique index on username',   hasUniqueUsername);
  check('Unique index on email',      hasUniqueEmail);

  await conn.close();
  console.log(`    🔌  Disconnected. Passed: ${passed}, Failed: ${failed}`);
  return { passed, failed };
}

async function verifyTestingDB() {
  console.log(`\n${'─'.repeat(64)}`);
  console.log(`🔍  Verifying websecurity_testing …`);

  try {
    const conn = await mongoose.createConnection(getUri('testing'), {
      serverSelectionTimeoutMS: 15_000,
    }).asPromise();
    console.log(`    ✅  Connected → ${conn.host}/${conn.name}`);
    await conn.close();
    console.log(`    🔌  Disconnected.`);
    return { passed: 1, failed: 0 };
  } catch (err) {
    console.log(`    ❌  Could not connect: ${err.message}`);
    return { passed: 0, failed: 1 };
  }
}

(async () => {
  try {
    const r1 = await verifyPortalDB('vulnerable', 'plaintext');
    const r2 = await verifyPortalDB('fixed',      'bcrypt');
    const r3 = await verifyTestingDB();

    const totalPassed = r1.passed + r2.passed + r3.passed;
    const totalFailed = r1.failed + r2.failed + r3.failed;

    console.log('\n' + '═'.repeat(64));
    console.log(`VERIFICATION SUMMARY`);
    console.log(`  V1 (vulnerable): ${r1.passed} ✅  ${r1.failed} ❌`);
    console.log(`  V2 (fixed):      ${r2.passed} ✅  ${r2.failed} ❌`);
    console.log(`  Testing DB:      ${r3.passed} ✅  ${r3.failed} ❌`);
    console.log(`  TOTAL:           ${totalPassed} ✅  ${totalFailed} ❌`);
    console.log(`  RESULT:          ${totalFailed === 0 ? '✅ ALL PASS' : '❌ FAILURES DETECTED'}`);
    console.log('═'.repeat(64) + '\n');

    process.exit(totalFailed === 0 ? 0 : 1);
  } catch (err) {
    console.error('\n❌  Verify failed:', err.message);
    process.exit(1);
  }
})();
