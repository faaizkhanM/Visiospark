'use strict';

/**
 * scripts/createIndexes.js
 *
 * Explicitly ensures all required MongoDB indexes exist in all three
 * Atlas databases. Safe to run repeatedly — Mongoose syncIndexes() is
 * idempotent.
 *
 * Run:  node scripts/createIndexes.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose  = require('mongoose');
const { getUri } = require('../config/databaseConfig');

// ── Schema factories (inline to avoid model-caching issues) ─────────────────
function makeUserSchema() {
  const s = new mongoose.Schema(
    {
      employeeId:  { type: Number },
      username:    { type: String },
      email:       { type: String },
      password:    { type: String },
      displayName: { type: String },
      role:        { type: String },
    },
    { collection: 'users' }
  );
  s.index({ employeeId: 1 }, { unique: true, name: 'employeeId_unique' });
  s.index({ username:   1 }, { unique: true, name: 'username_unique'   });
  s.index({ email:      1 }, { unique: true, name: 'email_unique'      });
  s.index({ role:       1 }, {               name: 'role_query'        });
  return s;
}

function makeTestResultSchema() {
  const s = new mongoose.Schema(
    { runId: String, testId: String, targetVersion: String, status: String, testedAt: Date },
    { collection: 'security_test_results' }
  );
  s.index({ runId: 1 },                              { name: 'runId_query'       });
  s.index({ testId: 1 },                             { name: 'testId_query'      });
  s.index({ targetVersion: 1 },                      { name: 'version_query'     });
  s.index({ status: 1 },                             { name: 'status_query'      });
  s.index({ testedAt: -1 },                          { name: 'testedAt_query'    });
  s.index({ testId: 1, targetVersion: 1, testedAt: -1 }, { name: 'compound_test' });
  return s;
}

function makeAuditLogSchema() {
  const s = new mongoose.Schema(
    { employeeId: Number, action: String, outcome: String, createdAt: Date },
    { collection: 'security_audit_logs' }
  );
  s.index({ createdAt: -1 },                          { name: 'createdAt_query'  });
  s.index({ employeeId: 1, createdAt: -1 },           { name: 'employee_time'    });
  s.index({ action: 1, createdAt: -1 },               { name: 'action_time'      });
  s.index({ outcome: 1 },                             { name: 'outcome_query'    });
  return s;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function makeModel(conn, name, schema) {
  try { conn.deleteModel(name); } catch (_) {}
  return conn.model(name, schema);
}

async function ensureIndexesForDB(dbKey, setupFn) {
  const label = `websecurity_${dbKey}`;
  console.log(`\n  🔧  ${label}`);

  const conn = await mongoose.createConnection(getUri(dbKey), {
    serverSelectionTimeoutMS: 15_000,
  }).asPromise();

  await setupFn(conn, label);
  await conn.close();
  console.log(`     🔌  Disconnected.`);
}

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n📑  Creating / verifying indexes in all three databases…');

  try {
    // Portal databases (users + audit logs)
    for (const dbKey of ['vulnerable', 'fixed']) {
      await ensureIndexesForDB(dbKey, async (conn, label) => {
        const User = makeModel(conn, 'User', makeUserSchema());
        await User.syncIndexes();
        console.log(`     ✅  users → indexes synced`);

        const AuditLog = makeModel(conn, 'SecurityAuditLog', makeAuditLogSchema());
        await AuditLog.syncIndexes();
        console.log(`     ✅  security_audit_logs → indexes synced`);
      });
    }

    // Testing database (test results + audit logs)
    await ensureIndexesForDB('testing', async (conn) => {
      const TestResult = makeModel(conn, 'SecurityTestResult', makeTestResultSchema());
      await TestResult.syncIndexes();
      console.log(`     ✅  security_test_results → indexes synced`);

      const AuditLog = makeModel(conn, 'SecurityAuditLog', makeAuditLogSchema());
      await AuditLog.syncIndexes();
      console.log(`     ✅  security_audit_logs → indexes synced`);
    });

    console.log('\n✅  All indexes created/verified.\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌  createIndexes failed:', err.message);
    process.exit(1);
  }
})();
