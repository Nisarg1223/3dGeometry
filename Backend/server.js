const path = require('node:path');
require('dotenv').config({
  path: [path.join(__dirname, '.env'), path.join(__dirname, '../.env')],
  quiet: true,
});
const app = require('./src/app');
const { startDatabase } = require('./src/bd_config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  const mail = require('./src/verificationMail');
  const { code, sandbox } = mail.settings();
  if (code) console.warn('[verification]', code, mail.hints[code]);
  else if (sandbox) console.warn('[verification]', mail.hints.MAIL_TEST_RECIPIENT);
  await startDatabase();
  app.listen(PORT, () => {
    console.log(`Tilzo Labs 3D Backend listening on http://localhost:${PORT}`);
  });
}

start();
