'use strict';

/**
 * scripts/seed.js  (v2)
 *
 * Populates BOTH portal databases with the three competition accounts.
 * Also ensures required indexes exist in all three databases.
 *
 * Rules:
 *  - Uses upsert (updateOne + upsert:true) → safe to run repeatedly
 *  - Never removes unrelated records
 *  - V1 (vulnerable): stores plaintext passwords
 *  - V2 (fixed):      stores bcrypt-hashed passwords
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('../config/databaseConfig');
const { hashPassword } = require('../utils/hashPassword');

// ── Competition seed data ────────────────────────────────────────────────────
const SEED_USERS = [
  {
    employeeId:  1,
    username:    'alice',
    password:    'Alice@123',
    role:        'employee',
    displayName: 'Alice Employee',
    email:       'alice@example.test',
  },
  {
    employeeId:  2,
    username:    'bob',
    password:    'Bob@123',
    role:        'employee',
    displayName: 'Bob Employee',
    email:       'bob@example.test',
  },
  {
    employeeId:  3,
    username:    'admin',
    password:    'Admin@123',
    role:        'admin',
    displayName: 'System Administrator',
    email:       'admin@example.test',
  },
];

// ── Schema (inline to avoid model-caching issues with multiple connections) ──
function userSchema() {
  return new mongoose.Schema(
    {
      employeeId:  { type: Number, required: true, unique: true },
      username:    { type: String, required: true, unique: true, lowercase: true, trim: true },
      email:       { type: String, required: true, unique: true, lowercase: true, trim: true },
      password:    { type: String, required: true },
      displayName: { type: String, required: true, trim: true },
      role:        { type: String, enum: ['employee', 'admin'], default: 'employee' },
      isActive:    { type: Boolean, default: true },
      lastLogin:   { type: Date, default: null },
    },
    { timestamps: true, collection: 'users' }
  );
}

function getUserModel(conn) {
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', userSchema());
}

// ── Ensure indexes exist ──────────────────────────────────────────────────────
async function ensureIndexes(User) {
  await User.syncIndexes();
}

// ── Seed one database ─────────────────────────────────────────────────────────
async function seedDatabase(dbKey, passwordTransform) {
  const label = `websecurity_${dbKey}`;
  console.log(`\n${'─'.repeat(64)}`);
  console.log(`🌱  Seeding ${label} …`);

  const conn = await mongoose.createConnection(getUri(dbKey), {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();

  console.log(`    ✅  Connected → ${conn.host}/${conn.name}`);

  const User = getUserModel(conn);
  await ensureIndexes(User);
  console.log('    📑  Indexes verified.');

  const summary = [];

  for (const u of SEED_USERS) {
    const storedPassword = await passwordTransform(u.password);

    // Upsert by employeeId — safe to repeat
    await User.updateOne(
      { employeeId: u.employeeId },
      {
        $set: {
          username:    u.username,
          email:       u.email,
          password:    storedPassword,
          displayName: u.displayName,
          role:        u.role,
          isActive:    true,
        },
      },
      { upsert: true }
    );

    const isBcrypt = storedPassword.startsWith('$2b$');
    console.log(
      `    ➕  [${u.employeeId}] ${u.username.padEnd(6)} (${u.role.padEnd(8)}) → ${
        isBcrypt ? `bcrypt hash (${u.password})` : `"${storedPassword}" [PLAINTEXT ⚠️]`
      }`
    );
    summary.push({ employeeId: u.employeeId, username: u.username, role: u.role });
  }

  await conn.close();
  console.log(`    🔌  Disconnected from ${label}.`);
  return summary;
}

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  try {
    // V1 – plaintext (identity function)
    const v1 = await seedDatabase('vulnerable', (p) => p);

    // V2 – bcrypt hashed
    const v2 = await seedDatabase('fixed', hashPassword);

    console.log('\n' + '═'.repeat(64));
    console.log('✅  Seeding complete. Summary:');
    v1.forEach((u) => console.log(`    V1  [${u.employeeId}] ${u.username} (${u.role})`));
    v2.forEach((u) => console.log(`    V2  [${u.employeeId}] ${u.username} (${u.role})`));
    console.log('═'.repeat(64) + '\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌  Seed failed:', err.message);
    process.exit(1);
  }
})();
