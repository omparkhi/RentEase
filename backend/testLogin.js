require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  const user = await User.findOne({ email: 'admin@yrs.com' });
  console.log('User found:', user ? 'YES' : 'NO');
  console.log('Role:', user?.role);
  console.log('isVerified:', user?.isVerified);
  console.log('isBanned:', user?.isBanned);
  console.log('Password hash exists:', !!user?.password);

  if (user) {
    const match = await user.comparePassword('admin123');
    console.log('Password match:', match ? '✅ YES' : '❌ NO');
  }

  process.exit(0);
}

test().catch(err => { console.error(err); process.exit(1); });