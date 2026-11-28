const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_VULNERABLE || 'websecurity_vulnerable';

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI is not set in .env');
  process.exit(1);
}

const seedUsers = [
  {
    id: 1,
    employeeId: 1,
    username: 'alice',
    password: 'Alice@123',
    role: 'user',
    display_name: 'Alice Mercer',
    displayName: 'Alice Mercer',
    email: 'alice@corp.local'
  },
  {
    id: 2,
    employeeId: 2,
    username: 'bob',
    password: 'Bob@123',
    role: 'user',
    display_name: 'Bob Vance',
    displayName: 'Bob Vance',
    email: 'bob@corp.local'
  },
  {
    id: 3,
    employeeId: 3,
    username: 'admin',
    password: 'Admin@123',
    role: 'admin',
    display_name: 'System Administrator',
    displayName: 'System Administrator',
    email: 'admin@corp.local'
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { dbName: DB_NAME });
    console.log(`Connected to MongoDB Atlas database: ${DB_NAME}`);

    await User.deleteMany({});
    console.log('Dropped existing users.');

    await User.insertMany(seedUsers);
    console.log(`Seeded ${seedUsers.length} users successfully.`);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
