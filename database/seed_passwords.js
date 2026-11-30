// Demo-only helper. The provided user.csv holds placeholder passwords
// ("DEMO_NOT_..."), which are not valid hashes, so nobody could log in.
// This replaces ONLY those placeholders with a bcrypt hash of DEMO_PASSWORD.
// Safe to re-run: real accounts (already hashed) are untouched.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const pool = require('../backend/config/database');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Password123!';
(async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [r] = await pool.execute("UPDATE `User` SET Password = ? WHERE Password LIKE 'DEMO\\_NOT\\_%'", [hash]);
  console.log(`Set demo password on ${r.affectedRows} seeded user(s). Login: user1@example.com (admin) / ${DEMO_PASSWORD}`);
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
