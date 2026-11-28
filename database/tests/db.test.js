'use strict';

/**
 * tests/db.test.js
 * Jest test suite – validates both Atlas databases after seeding.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt   = require('bcrypt');

const URI_VULNERABLE = process.env.MONGODB_URI_VULNERABLE;
const URI_FIXED      = process.env.MONGODB_URI_FIXED;

const EXPECTED_USERS = [
  { username: 'alice', password: 'Alice@123', role: 'employee' },
  { username: 'bob',   password: 'Bob@123',   role: 'employee' },
  { username: 'admin', password: 'Admin@123', role: 'admin'    },
];

function makeUserModel(conn) {
  const schema = new mongoose.Schema(
    { username: String, email: String, password: String, role: String, isActive: Boolean },
    { collection: 'users' }
  );
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', schema);
}

// ── Shared connection handles ─────────────────────────────────────────────────
let vulnConn, fixedConn;

beforeAll(async () => {
  [vulnConn, fixedConn] = await Promise.all([
    mongoose.createConnection(URI_VULNERABLE, { serverSelectionTimeoutMS: 15_000 }).asPromise(),
    mongoose.createConnection(URI_FIXED,      { serverSelectionTimeoutMS: 15_000 }).asPromise(),
  ]);
}, 30_000);

afterAll(async () => {
  await Promise.all([vulnConn.close(), fixedConn.close()]);
});

// ═══════════════════════════════════════════════════════════════════════════════
// V1 – Vulnerable Database (plaintext passwords)
// ═══════════════════════════════════════════════════════════════════════════════
describe('V1 – websecurity_vulnerable (plaintext passwords)', () => {
  let VulnUser, vulnUsers;

  beforeAll(async () => {
    VulnUser  = makeUserModel(vulnConn);
    vulnUsers = await VulnUser.find({}).lean();
  });

  test('should contain exactly 3 users', () => {
    expect(vulnUsers).toHaveLength(3);
  });

  test.each(EXPECTED_USERS)(
    '$username exists with correct role',
    ({ username, role }) => {
      const user = vulnUsers.find((u) => u.username === username);
      expect(user).toBeDefined();
      expect(user.role).toBe(role);
    }
  );

  test.each(EXPECTED_USERS)(
    '$username has PLAINTEXT password stored',
    ({ username, password }) => {
      const user = vulnUsers.find((u) => u.username === username);
      expect(user).toBeDefined();
      expect(user.password).toBe(password);            // exact match
      expect(user.password).not.toMatch(/^\$2[ab]\$/); // NOT a bcrypt hash
    }
  );

  test('no user should have a bcrypt-hashed password (vulnerability confirmed)', () => {
    const anyHashed = vulnUsers.some((u) => u.password && u.password.startsWith('$2b$'));
    expect(anyHashed).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// V2 – Fixed Database (bcrypt-hashed passwords)
// ═══════════════════════════════════════════════════════════════════════════════
describe('V2 – websecurity_fixed (bcrypt-hashed passwords)', () => {
  let FixedUser, fixedUsers;

  beforeAll(async () => {
    FixedUser  = makeUserModel(fixedConn);
    fixedUsers = await FixedUser.find({}).lean();
  });

  test('should contain exactly 3 users', () => {
    expect(fixedUsers).toHaveLength(3);
  });

  test.each(EXPECTED_USERS)(
    '$username exists with correct role',
    ({ username, role }) => {
      const user = fixedUsers.find((u) => u.username === username);
      expect(user).toBeDefined();
      expect(user.role).toBe(role);
    }
  );

  test.each(EXPECTED_USERS)(
    '$username password is a bcrypt hash (not plaintext)',
    ({ username }) => {
      const user = fixedUsers.find((u) => u.username === username);
      expect(user).toBeDefined();
      expect(user.password).toMatch(/^\$2b\$\d+\$/); // bcrypt $2b$ format
    }
  );

  test.each(EXPECTED_USERS)(
    '$username bcrypt hash verifies correctly against original password',
    async ({ username, password }) => {
      const user = fixedUsers.find((u) => u.username === username);
      expect(user).toBeDefined();
      const match = await bcrypt.compare(password, user.password);
      expect(match).toBe(true);
    }
  );

  test('salt rounds should be >= 10 (secure configuration)', () => {
    for (const user of fixedUsers) {
      const rounds = bcrypt.getRounds(user.password);
      expect(rounds).toBeGreaterThanOrEqual(10);
    }
  });

  test('no user should have plaintext password', () => {
    const anyPlaintext = EXPECTED_USERS.some(({ password }) =>
      fixedUsers.some((u) => u.password === password)
    );
    expect(anyPlaintext).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Cross-DB: Security posture comparison
// ═══════════════════════════════════════════════════════════════════════════════
describe('Cross-DB security comparison', () => {
  let vulnUsers, fixedUsers;

  beforeAll(async () => {
    const VulnUser  = makeUserModel(vulnConn);
    const FixedUser = makeUserModel(fixedConn);
    [vulnUsers, fixedUsers] = await Promise.all([
      VulnUser.find({}).lean(),
      FixedUser.find({}).lean(),
    ]);
  });

  test('same set of usernames exist in both databases', () => {
    const vulnNames  = new Set(vulnUsers.map((u) => u.username));
    const fixedNames = new Set(fixedUsers.map((u) => u.username));
    for (const name of vulnNames) expect(fixedNames).toContain(name);
    for (const name of fixedNames) expect(vulnNames).toContain(name);
  });

  test('passwords differ between V1 and V2 for every user', () => {
    for (const v1 of vulnUsers) {
      const v2 = fixedUsers.find((u) => u.username === v1.username);
      if (v2) expect(v1.password).not.toBe(v2.password);
    }
  });
});
