const mongoose = require('mongoose');

let memoryServer = null;

async function connectDb({ mongoUri, useInMemory } = {}) {
  mongoose.set('strictQuery', true);

  if (mongoUri && !useInMemory) {
    await mongoose.connect(mongoUri);
    return { uri: mongoUri, inMemory: false, engine: 'mongodb' };
  }

  // No external MongoDB configured: run a real MongoDB engine in-process so
  // local dev needs zero setup (matches the project's original goal of not
  // requiring a separately installed/running mongod).
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri('smart_internship_freelance');
  await mongoose.connect(uri);
  return { uri, inMemory: true, engine: 'mongodb-memory-server' };
}

async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDb, disconnectDb };
