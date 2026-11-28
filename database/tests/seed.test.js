'use strict';

/**
 * tests/seed.test.js
 * Verifies seed data is present and correct in both portal databases.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('../config/databaseConfig');
const { validateUsers, printReport } = require('../utils/validateDatabase');

let vulnConn, fixedConn;

function makeUserModel(conn) {
  const schema = new mongoose.Schema(
    { employeeId: Number, username: String, email: String, password: String, role: String, displayName: String },
    { collection: 'users' }
  );
  try { conn.deleteModel('User'); } catch (_) {}
  return conn.model('User', schema);
}

beforeAll(async () => {
  [vulnConn, fixedConn] = await Promise.all([
    mongoose.createConnection(getUri('vulnerable'), { serverSelectionTimeoutMS: 15_000 }).asPromise(),
    mongoose.createConnection(getUri('fixed'),      { serverSelectionTimeoutMS: 15_000 }).asPromise(),
  ]);
}, 30_000);

afterAll(async () => {
  await Promise.all([vulnConn.close(), fixedConn.close()]);
});

// ── V1 ────────────────────────────────────────────────────────────────────────
describe('Seed — websecurity_vulnerable (plaintext)', () => {
  let vulnUsers, report;

  beforeAll(async () => {
    const VulnUser = makeUserModel(vulnConn);
    vulnUsers = await VulnUser.find({}).lean();
    report = await validateUsers(vulnUsers, 'plaintext');
    printReport('V1 Validation', report);
  });

  test('exactly 3 users seeded', () => expect(vulnUsers).toHaveLength(3));

  test.each([
    [1, 'alice', 'employee'],
    [2, 'bob',   'employee'],
    [3, 'admin', 'admin'],
  ])('EID %d (%s) has role %s', (eid, name, role) => {
    const u = vulnUsers.find((x) => x.employeeId === eid);
    expect(u).toBeDefined();
    expect(u.username).toBe(name);
    expect(u.role).toBe(role);
  });

  test('alice password is PLAINTEXT Alice@123', () => {
    const u = vulnUsers.find((x) => x.employeeId === 1);
    expect(u.password).toBe('Alice@123');
  });

  test('bob password is PLAINTEXT Bob@123', () => {
    const u = vulnUsers.find((x) => x.employeeId === 2);
    expect(u.password).toBe('Bob@123');
  });

  test('admin password is PLAINTEXT Admin@123', () => {
    const u = vulnUsers.find((x) => x.employeeId === 3);
    expect(u.password).toBe('Admin@123');
  });

  test('no password is bcrypt-hashed (vulnerability confirmed)', () => {
    const anyBcrypt = vulnUsers.some((u) => u.password && u.password.startsWith('$2b$'));
    expect(anyBcrypt).toBe(false);
  });

  test('validate report has zero failures', () => {
    expect(report.failed).toBe(0);
  });
});

// ── V2 ────────────────────────────────────────────────────────────────────────
describe('Seed — websecurity_fixed (bcrypt)', () => {
  let fixedUsers, report;

  beforeAll(async () => {
    const FixedUser = makeUserModel(fixedConn);
    fixedUsers = await FixedUser.find({}).lean();
    report = await validateUsers(fixedUsers, 'bcrypt');
    printReport('V2 Validation', report);
  });

  test('exactly 3 users seeded', () => expect(fixedUsers).toHaveLength(3));

  test.each([
    [1, 'alice', 'employee'],
    [2, 'bob',   'employee'],
    [3, 'admin', 'admin'],
  ])('EID %d (%s) has role %s', (eid, name, role) => {
    const u = fixedUsers.find((x) => x.employeeId === eid);
    expect(u).toBeDefined();
    expect(u.username).toBe(name);
    expect(u.role).toBe(role);
  });

  test.each([
    [1, 'Alice@123'],
    [2, 'Bob@123'],
    [3, 'Admin@123'],
  ])('EID %d bcrypt hash verifies correctly', async (eid, pw) => {
    const bcrypt = require('bcrypt');
    const u = fixedUsers.find((x) => x.employeeId === eid);
    expect(u).toBeDefined();
    expect(u.password).toMatch(/^\$2b\$\d+\$/);
    const ok = await bcrypt.compare(pw, u.password);
    expect(ok).toBe(true);
  });

  test('salt rounds >= 10 on all hashes', () => {
    const bcrypt = require('bcrypt');
    fixedUsers.forEach((u) => {
      expect(bcrypt.getRounds(u.password)).toBeGreaterThanOrEqual(10);
    });
  });

  test('validate report has zero failures', () => {
    expect(report.failed).toBe(0);
  });
});

// ── Cross-DB ──────────────────────────────────────────────────────────────────
describe('Seed — cross-database consistency', () => {
  let vulnUsers, fixedUsers;

  beforeAll(async () => {
    const VulnUser  = makeUserModel(vulnConn);
    const FixedUser = makeUserModel(fixedConn);
    [vulnUsers, fixedUsers] = await Promise.all([
      VulnUser.find({}).lean(),
      FixedUser.find({}).lean(),
    ]);
  });

  test('same employeeIds in both databases', () => {
    const v1 = new Set(vulnUsers.map((u) => u.employeeId));
    const v2 = new Set(fixedUsers.map((u) => u.employeeId));
    expect([...v1].sort()).toEqual([...v2].sort());
  });

  test('same usernames in both databases', () => {
    const v1 = new Set(vulnUsers.map((u) => u.username));
    const v2 = new Set(fixedUsers.map((u) => u.username));
    expect([...v1].sort()).toEqual([...v2].sort());
  });

  test('passwords differ between V1 and V2 (bcrypt ≠ plaintext)', () => {
    for (const v1u of vulnUsers) {
      const v2u = fixedUsers.find((x) => x.employeeId === v1u.employeeId);
      if (v2u) expect(v1u.password).not.toBe(v2u.password);
    }
  });
});
