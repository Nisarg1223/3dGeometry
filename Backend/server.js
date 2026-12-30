const path = require('node:path');
require('dotenv').config({
  path: [path.join(__dirname, '.env'), path.join(__dirname, '../.env')],
  quiet: true,
});
const app = require('./src/app');
const { startDatabase } = require('./src/bd_config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  await startDatabase();
  app.listen(PORT, () => {
    console.log(`Tilzo Labs 3D Backend listening on http://localhost:${PORT}`);
  });
}

start();
