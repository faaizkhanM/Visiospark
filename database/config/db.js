'use strict';

/**
 * config/db.js  (v2)
 * Reusable Mongoose connection helper.
 *
 * Usage:
 *   const { connectDB, disconnectDB } = require('./config/db');
 *   await connectDB('vulnerable');   // or 'fixed' | 'testing' | explicit URI
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { getUri } = require('./databaseConfig');

// Track open connections by logical key to avoid duplicate connections
const _connections = new Map();

const CONNECTION_OPTS = {
  serverSelectionTimeoutMS: 15_000,
  socketTimeoutMS: 45_000,
  maxPoolSize: 10,
};

/**
 * Open a Mongoose connection.
 * @param {string} [dbKeyOrUri]  Logical key ('vulnerable','fixed','testing')
 *                               or a full mongodb+srv:// URI.
 *                               Defaults to process.env.MONGODB_URI.
 * @returns {Promise<mongoose.Connection>}
 */
async function connectDB(dbKeyOrUri) {
  const isKey = dbKeyOrUri && !dbKeyOrUri.startsWith('mongodb');
  const uri   = isKey
    ? getUri(dbKeyOrUri)
    : (dbKeyOrUri || process.env.MONGODB_URI || getUri('fixed'));

  const cacheKey = dbKeyOrUri || 'default';

  if (_connections.has(cacheKey)) {
    const existing = _connections.get(cacheKey);
    if (existing.readyState === 1) {
      return existing;  // already open
    }
  }

  try {
    const conn = await mongoose.createConnection(uri, CONNECTION_OPTS).asPromise();
    _connections.set(cacheKey, conn);

    // Log without exposing credentials
    const dbName = conn.name || uri.split('/').pop().split('?')[0];
    console.log(`✅  MongoDB connected → ${conn.host}  [${dbName}]`);

    conn.on('error',        (err) => console.error(`❌  DB error [${dbName}]:`, err.message));
    conn.on('disconnected', ()    => { console.warn(`⚠️   DB disconnected [${dbName}]`); _connections.delete(cacheKey); });

    return conn;
  } catch (err) {
    console.error(`❌  MongoDB connection failed: ${err.message}`);
    throw err;
  }
}

/**
 * Close a specific connection (or all if no key given).
 * @param {string} [cacheKey]
 */
async function disconnectDB(cacheKey) {
  if (cacheKey) {
    const conn = _connections.get(cacheKey);
    if (conn) { await conn.close(); _connections.delete(cacheKey); }
  } else {
    for (const [k, conn] of _connections) {
      await conn.close();
      _connections.delete(k);
    }
  }
  console.log('🔌  MongoDB disconnected.');
}

/** Returns a cached connection or opens a new one. */
async function getConnection(dbKeyOrUri) {
  return connectDB(dbKeyOrUri);
}

module.exports = { connectDB, disconnectDB, getConnection };
