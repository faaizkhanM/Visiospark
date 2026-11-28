'use strict';

/**
 * scripts/reset.js
 *
 * Resets ONLY the three competition-owned synthetic accounts in both
 * portal databases. Never drops the entire cluster or unrelated collections.
 *
 * REQUIRES explicit confirmation before any destructive operation.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose  = require('mongoose');
const readline  = require('readline');
const { getUri } = require('../config/databaseConfig');

// Competition-owned employee IDs — only these records are touched
const COMPETITION_IDS = [1, 2, 3];

function getUserModel(conn) {
  const schema = new mongoose.Schema(
    { employeeId: Number, username: String, email: String, password: String, role: String, displayName: String },
    { collection: 'users' }
  );
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', schema);
}

async function confirm(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

async function resetDatabase(dbKey) {
  const label = `websecurity_${dbKey}`;
  console.log(`\n${'─'.repeat(64)}`);
  console.log(`🗑   Resetting competition accounts in ${label} …`);

  const conn = await mongoose.createConnection(getUri(dbKey), {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();

  console.log(`    ✅  Connected → ${conn.host}/${conn.name}`);

  const User  = getUserModel(conn);
  const result = await User.deleteMany({ employeeId: { $in: COMPETITION_IDS } });

  console.log(`    🗑   Deleted ${result.deletedCount} competition account(s).`);
  await conn.close();
  console.log(`    🔌  Disconnected from ${label}.`);
}

(async () => {
  console.log('\n⚠️  RESET SCRIPT');
  console.log('This will DELETE the 3 competition synthetic accounts from');
  console.log('websecurity_vulnerable AND websecurity_fixed.');
  console.log('All other records will remain untouched.\n');

  // Check for --force flag (CI use)
  const isForced = process.argv.includes('--force');
  if (!isForced) {
    const ans = await confirm('Type "RESET" to confirm, or anything else to abort: ');
    if (ans !== 'reset') {
      console.log('\n🚫  Reset aborted. No data was changed.\n');
      process.exit(0);
    }
  }

  try {
    await resetDatabase('vulnerable');
    await resetDatabase('fixed');
    console.log('\n✅  Reset complete. Run npm run seed to reseed.\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌  Reset failed:', err.message);
    process.exit(1);
  }
})();
