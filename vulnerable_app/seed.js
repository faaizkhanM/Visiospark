const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = 'mongodb://127.0.0.1:27017/visiospark_vuln';

const seedUsers = [
  {
    id: 1,
    username: 'alice',
    password: 'alice123',
    role: 'user',
    display_name: 'Alice Mercer',
    email: 'alice@corp.local'
  },
  {
    id: 2,
    username: 'bob',
    password: 'bob123',
    role: 'user',
    display_name: 'Bob Vance',
    email: 'bob@corp.local'
  },
  {
    id: 3,
    username: 'admin',
    password: 'admin123',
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
    console.log(`Seeded ${seedUsers.length} users successfully.`);
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
