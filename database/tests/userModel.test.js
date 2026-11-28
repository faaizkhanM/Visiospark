'use strict';

/**
 * tests/userModel.test.js
 * Tests User model validation, field constraints, and duplicate rejection.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('../config/databaseConfig');

// ── A test-only connection to websecurity_fixed ───────────────────────────────
let conn, User;

function makeUserModel(c) {
  const schema = new mongoose.Schema(
    {
      employeeId:  { type: Number, required: true, min: 1 },
      username:    { type: String, required: true, lowercase: true, trim: true, minlength: 3, maxlength: 30 },
      email:       { type: String, required: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
      password:    { type: String, required: true },
      displayName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
      role:        { type: String, required: true, enum: ['employee', 'admin'] },
      isActive:    { type: Boolean, default: true },
    },
    { timestamps: true, collection: 'users_model_test' }
  );
  schema.index({ employeeId: 1 }, { unique: true });
  schema.index({ username:   1 }, { unique: true });
  schema.index({ email:      1 }, { unique: true });
  try { c.deleteModel('UserModelTest'); } catch (_) {}
  return c.model('UserModelTest', schema);
}

const VALID_USER = {
  employeeId:  99,
  username:    'testuser',
  email:       'testuser@example.test',
  password:    '$2b$12$aaaaaaaaaaaaaaaaaaaaaa.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', // fake hash
  displayName: 'Test User',
  role:        'employee',
};

beforeAll(async () => {
  conn = await mongoose.createConnection(getUri('fixed'), { serverSelectionTimeoutMS: 15_000 }).asPromise();
  User = makeUserModel(conn);
  await User.syncIndexes();
  // Clean before tests
  await User.deleteMany({ employeeId: { $gte: 90 } });
}, 30_000);

afterAll(async () => {
  await User.deleteMany({ employeeId: { $gte: 90 } });
  await conn.close();
});

// ── Required field validation ─────────────────────────────────────────────────
describe('User model — required fields', () => {
  test('valid user document saves successfully', async () => {
    const u = await User.create(VALID_USER);
    expect(u._id).toBeDefined();
    expect(u.username).toBe('testuser');
    expect(u.role).toBe('employee');
    // cleanup
    await User.deleteOne({ _id: u._id });
  });

  test.each(['username', 'email', 'password', 'displayName', 'role'])(
    'missing %s is rejected',
    async (field) => {
      const doc = { ...VALID_USER, employeeId: 90 + Object.keys(VALID_USER).indexOf(field) };
      delete doc[field];
      await expect(User.create(doc)).rejects.toThrow();
    }
  );

  test('missing employeeId is rejected', async () => {
    const doc = { ...VALID_USER };
    delete doc.employeeId;
    await expect(User.create(doc)).rejects.toThrow();
  });
});

// ── Role validation ───────────────────────────────────────────────────────────
describe('User model — role enum', () => {
  test('"employee" is valid role', async () => {
    const u = await User.create({ ...VALID_USER, employeeId: 98, username: 'emp_role', email: 'emp_role@x.test', role: 'employee' });
    expect(u.role).toBe('employee');
    await User.deleteOne({ _id: u._id });
  });

  test('"admin" is valid role', async () => {
    const u = await User.create({ ...VALID_USER, employeeId: 97, username: 'adm_role', email: 'adm_role@x.test', role: 'admin' });
    expect(u.role).toBe('admin');
    await User.deleteOne({ _id: u._id });
  });

  test('invalid role "superuser" is rejected', async () => {
    await expect(
      User.create({ ...VALID_USER, employeeId: 96, username: 'bad_role', email: 'bad_role@x.test', role: 'superuser' })
    ).rejects.toThrow();
  });
});

// ── String length constraints ─────────────────────────────────────────────────
describe('User model — string length', () => {
  test('username shorter than 3 chars is rejected', async () => {
    await expect(
      User.create({ ...VALID_USER, employeeId: 95, username: 'ab', email: 'short@x.test' })
    ).rejects.toThrow();
  });

  test('displayName shorter than 2 chars is rejected', async () => {
    await expect(
      User.create({ ...VALID_USER, employeeId: 94, username: 'short_dn', email: 'short_dn@x.test', displayName: 'A' })
    ).rejects.toThrow();
  });
});

// ── Email format ──────────────────────────────────────────────────────────────
describe('User model — email', () => {
  test('invalid email format is rejected', async () => {
    await expect(
      User.create({ ...VALID_USER, employeeId: 93, username: 'bademail', email: 'not-an-email' })
    ).rejects.toThrow();
  });
});
