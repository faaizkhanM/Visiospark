'use strict';

/**
 * tests/integrity.test.js
 * Database integrity: validate field constraints, security test result
 * persistence in websecurity_testing, and connection failure handling.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('../config/databaseConfig');

let testingConn;

function makeTestResultModel(conn) {
  const schema = new mongoose.Schema(
    {
      runId:          { type: String, required: true },
      testId:         { type: String, required: true, enum: ['V1','V2','V3','V4','V5'] },
      vulnerability:  { type: String, required: true },
      targetVersion:  { type: String, required: true, enum: ['vulnerable', 'fixed'] },
      targetRoute:    { type: String },
      httpMethod:     { type: String, uppercase: true },
      status:         { type: String, required: true, enum: ['VULNERABLE','NOT_VULNERABLE','INCONCLUSIVE','ERROR'] },
      evidence:       { type: String },
      testedAt:       { type: Date, default: Date.now },
      durationMs:     { type: Number, default: 0 },
    },
    { timestamps: true, collection: 'integrity_test_results' }
  );
  schema.index({ runId: 1 });
  schema.index({ testId: 1, targetVersion: 1 });
  try { conn.deleteModel('IntegrityTestResult'); } catch (_) {}
  return conn.model('IntegrityTestResult', schema);
}

beforeAll(async () => {
  testingConn = await mongoose.createConnection(getUri('testing'), {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();
}, 30_000);

afterAll(async () => {
  await testingConn.close();
});

// ── Security test result persistence ─────────────────────────────────────────
describe('SecurityTestResult — persistence in websecurity_testing', () => {
  let TestResult;
  const RUN_ID = `integrity-test-${Date.now()}`;

  beforeAll(async () => {
    TestResult = makeTestResultModel(testingConn);
    await TestResult.syncIndexes();
    await TestResult.deleteMany({ runId: { $regex: /^integrity-test-/ } });
  });

  afterAll(async () => {
    await TestResult.deleteMany({ runId: { $regex: /^integrity-test-/ } });
  });

  test('can persist a VULNERABLE result for V1-SQL Injection', async () => {
    const r = await TestResult.create({
      runId:         RUN_ID,
      testId:        'V1',
      vulnerability: 'SQL Injection',
      targetVersion: 'vulnerable',
      targetRoute:   '/login',
      httpMethod:    'POST',
      status:        'VULNERABLE',
      evidence:      'POST /login username=\' OR 1=1-- returned 200 with admin session',
      durationMs:    43,
    });
    expect(r._id).toBeDefined();
    expect(r.status).toBe('VULNERABLE');
  });

  test('can persist a NOT_VULNERABLE result for V2-SQL Injection', async () => {
    const r = await TestResult.create({
      runId:         RUN_ID,
      testId:        'V1',
      vulnerability: 'SQL Injection',
      targetVersion: 'fixed',
      targetRoute:   '/login',
      httpMethod:    'POST',
      status:        'NOT_VULNERABLE',
      durationMs:    38,
    });
    expect(r.status).toBe('NOT_VULNERABLE');
  });

  test('all 5 test IDs are storable', async () => {
    const vuln = ['SQL Injection','Authentication Bypass','Privilege Escalation','IDOR / Broken Access Control','Reflected XSS'];
    for (let i = 0; i < 5; i++) {
      const r = await TestResult.create({
        runId: RUN_ID, testId: `V${i+1}`, vulnerability: vuln[i],
        targetVersion: 'vulnerable', status: 'INCONCLUSIVE', durationMs: 10,
      });
      expect(r.testId).toBe(`V${i+1}`);
    }
  });

  test('invalid testId (V6) is rejected', async () => {
    await expect(
      TestResult.create({ runId: RUN_ID, testId: 'V6', vulnerability: 'Unknown', targetVersion: 'vulnerable', status: 'ERROR' })
    ).rejects.toThrow();
  });

  test('invalid status is rejected', async () => {
    await expect(
      TestResult.create({ runId: RUN_ID, testId: 'V1', vulnerability: 'SQL Injection', targetVersion: 'vulnerable', status: 'PASS' })
    ).rejects.toThrow();
  });

  test('results can be queried by runId', async () => {
    const results = await TestResult.find({ runId: RUN_ID }).lean();
    expect(results.length).toBeGreaterThanOrEqual(2);
  });

  test('results can be compared between vulnerable and fixed', async () => {
    const v1 = await TestResult.find({ runId: RUN_ID, targetVersion: 'vulnerable' }).lean();
    const v2 = await TestResult.find({ runId: RUN_ID, targetVersion: 'fixed' }).lean();
    expect(v1.length).toBeGreaterThan(0);
    expect(v2.length).toBeGreaterThan(0);
  });
});

// ── Connection failure handling ───────────────────────────────────────────────
describe('Connection failure handling', () => {
  test('invalid URI throws within timeout', async () => {
    const badUri = 'mongodb+srv://invalid:invalid@nonexistent.mongodb.net/test?retryWrites=true&w=majority';
    await expect(
      mongoose.createConnection(badUri, { serverSelectionTimeoutMS: 3_000 }).asPromise()
    ).rejects.toThrow();
  }, 10_000);
});
