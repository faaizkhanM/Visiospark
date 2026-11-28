'use strict';

/**
 * tests/indexes.test.js
 * Verifies that unique MongoDB indexes reject duplicates correctly.
 * Uses an isolated test collection to avoid touching real data.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('../config/databaseConfig');

let conn, User;

function makeModel(c) {
  const schema = new mongoose.Schema(
    {
      employeeId:  { type: Number, required: true },
      username:    { type: String, required: true, lowercase: true },
      email:       { type: String, required: true, lowercase: true },
      password:    { type: String, required: true },
      displayName: { type: String, required: true },
      role:        { type: String, default: 'employee' },
    },
    { collection: 'users_index_test' }
  );
  schema.index({ employeeId: 1 }, { unique: true });
  schema.index({ username:   1 }, { unique: true });
  schema.index({ email:      1 }, { unique: true });
  try { c.deleteModel('UserIndexTest'); } catch (_) {}
  return c.model('UserIndexTest', schema);
}

const BASE = {
  employeeId: 100,
  username: 'idx_alice',
  email: 'idx_alice@example.test',
  password: '$2b$12$hash',
  displayName: 'Index Alice',
  role: 'employee',
};

beforeAll(async () => {
  conn = await mongoose.createConnection(getUri('fixed'), { serverSelectionTimeoutMS: 15_000 }).asPromise();
  User = makeModel(conn);
  await User.syncIndexes();
  await User.deleteMany({});
  await User.create(BASE);
}, 30_000);

afterAll(async () => {
  await User.deleteMany({});
  await conn.close();
});

describe('Unique index — employeeId', () => {
  test('duplicate employeeId is rejected at DB level', async () => {
    await expect(
      User.create({ ...BASE, username: 'other_user', email: 'other@example.test' })
    ).rejects.toMatchObject({ code: 11000 });
  });
});

describe('Unique index — username', () => {
  test('duplicate username is rejected at DB level', async () => {
    await expect(
      User.create({ ...BASE, employeeId: 101, email: 'other2@example.test' })
    ).rejects.toMatchObject({ code: 11000 });
  });
});

describe('Unique index — email', () => {
  test('duplicate email is rejected at DB level', async () => {
    await expect(
      User.create({ ...BASE, employeeId: 102, username: 'third_user' })
    ).rejects.toMatchObject({ code: 11000 });
  });
});

describe('Unique indexes — positive', () => {
  test('different employeeId, username and email creates successfully', async () => {
    const u = await User.create({
      employeeId: 200,
      username:   'idx_bob',
      email:      'idx_bob@example.test',
      password:   '$2b$12$hash',
      displayName: 'Index Bob',
    });
    expect(u.employeeId).toBe(200);
    await User.deleteOne({ _id: u._id });
  });
});
