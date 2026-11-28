const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const MONGO_URI = 'mongodb://127.0.0.1:27017/visiospark_fixed';
const SALT_ROUNDS = 10;

const seedUsers = [
  {
    id: 1,
    username: 'alice',
    password: bcrypt.hashSync('alice123', SALT_ROUNDS),
    role: 'user',
    display_name: 'Alice Mercer',
    email: 'alice@corp.local'
  },
  {
    id: 2,
    username: 'bob',
    password: bcrypt.hashSync('bob123', SALT_ROUNDS),
    role: 'user',
    display_name: 'Bob Vance',
    email: 'bob@corp.local'
  },
  {
    id: 3,
    username: 'admin',
    password: bcrypt.hashSync('admin123', SALT_ROUNDS),
    role: 'admin',
    display_name: 'System Administrator',
    email: 'admin@corp.local'
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB:', MONGO_URI);

    await User.deleteMany({});
    console.log('Dropped existing users.');

    await User.insertMany(seedUsers);
    console.log(`Seeded ${seedUsers.length} users with bcrypt-hashed passwords.`);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
