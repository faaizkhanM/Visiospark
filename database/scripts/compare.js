'use strict';

/**
 * scripts/compare.js
 * Side-by-side security comparison between V1 (vulnerable) and V2 (fixed).
 * Outputs a table showing:
 *   - Storage method (plaintext vs hash)
 *   - Hash prefix ($2b$…) in V2
 *   - Security rating
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');

const URI_VULNERABLE = process.env.MONGODB_URI_VULNERABLE;
const URI_FIXED      = process.env.MONGODB_URI_FIXED;

function makeUserModel(conn) {
  const schema = new mongoose.Schema(
    { username: String, email: String, password: String, role: String },
    { collection: 'users' }
  );
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', schema);
}

async function fetchUsers(uri) {
  const conn = await mongoose.createConnection(uri, {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();
  const User  = makeUserModel(conn);
  const users = await User.find({}).sort({ username: 1 }).lean();
  await conn.close();
  return users;
}

function truncate(str, len = 40) {
  if (!str) return 'N/A';
  return str.length > len ? str.slice(0, len) + '…' : str;
}

(async () => {
  try {
    console.log('\n🔎  Fetching data from both databases …');
    const [vulnerable, fixed] = await Promise.all([
      fetchUsers(URI_VULNERABLE),
      fetchUsers(URI_FIXED),
    ]);

    console.log('\n' + '═'.repeat(110));
    console.log('  SECURITY COMPARISON: websecurity_vulnerable  vs  websecurity_fixed');
    console.log('═'.repeat(110));
    console.log(
      '  Username'.padEnd(12) +
      '  Role'.padEnd(10) +
      '  V1 Password (PLAINTEXT ⚠️)'.padEnd(30) +
      '  V2 Password (BCRYPT ✅)'.padEnd(50) +
      '  Rounds'
    );
    console.log('─'.repeat(110));

    for (const v2User of fixed) {
      const v1User = vulnerable.find((u) => u.username === v2User.username);
      const v1Pass = v1User ? v1User.password : 'NOT FOUND';
      const isBcrypt = v2User.password && v2User.password.startsWith('$2b$');
      const rounds = isBcrypt ? require('bcrypt').getRounds(v2User.password) : '—';

      console.log(
        ('  ' + v2User.username).padEnd(12) +
        ('  ' + v2User.role).padEnd(10) +
        ('  ' + truncate(v1Pass, 20)).padEnd(30) +
        ('  ' + truncate(v2User.password, 45)).padEnd(50) +
        '  ' + rounds
      );
    }

    console.log('═'.repeat(110));
    console.log('\n⚠️   V1 stores passwords in plaintext — anyone with DB access sees them directly!');
    console.log('✅   V2 stores bcrypt hashes — even DB admins cannot reverse-engineer the password.\n');
    process.exit(0);
  } catch (err) {
    console.error('❌  Compare failed:', err.message);
    process.exit(1);
  }
})();
