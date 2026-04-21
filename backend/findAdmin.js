require('dotenv').config();
const mongoose = require('mongoose');

async function find() {
  // Connect WITHOUT a specific database name
  const baseUri = process.env.MONGO_URI.split('?')[0].replace(/\/[^/]*$/, '');
  console.log('Connecting to:', process.env.MONGO_URI);
  
  await mongoose.connect(process.env.MONGO_URI);
  
  // List all collections in current DB
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log('\nCollections in current DB:', collections.map(c => c.name));
  
  // Try to find any user
  const users = await mongoose.connection.db.collection('users').find({}).toArray();
  console.log('\nAll users in current DB:', users.length);
  users.forEach(u => console.log(' -', u.email, '| role:', u.role));
  
  process.exit(0);
}

find().catch(err => { console.error(err.message); process.exit(1); });