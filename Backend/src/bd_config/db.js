const mongoose = require('mongoose');

let lastHint;

function connectionHint(error, uri) {
  if (error.name === 'MongoParseError' || error.name === 'MongoInvalidArgumentError')
    return 'Check the MONGO_URI format and URL-encode special characters in the password.';
  if (error.code === 18 || /authentication failed|bad auth/i.test(error.message))
    return 'Check the MongoDB database username, password and authSource in MONGO_URI.';
  if (/ENOTFOUND|EAI_AGAIN|querySrv/i.test(error.message))
    return 'Check the MongoDB hostname, DNS and cluster availability.';
  if (/^mongodb:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(uri))
    return 'Start the local MongoDB service or set MONGO_URI in Backend/.env and restart the API.';
  return 'Check the MongoDB host and network access. For Atlas, check cluster status and the IP access list.';
}

async function connectDB() {
  const uri = process.env.MONGO_URI?.trim() || 'mongodb://127.0.0.1:27017/geometrics_3d';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: process.env.MONGO_URI ? 10000 : 2500,
    });
    lastHint = undefined;
    console.log('MongoDB connected');
    return true;
  } catch (error) {
    // Never print the driver message. It can contain credentials.
    lastHint = connectionHint(error, uri);
    console.warn('MongoDB unavailable.', lastHint);
    return false;
  }
}

// Mongoose handles later disconnects itself, but not failed initial connections.
async function startDatabase(delay = 5000) {
  if (await connectDB()) return;
  console.warn(`Retrying MongoDB in ${delay / 1000}s.`);
  setTimeout(() => startDatabase(Math.min(delay * 2, 60000)), delay).unref();
}

function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, startDatabase, isDBConnected, getDatabaseHint: () => lastHint };
