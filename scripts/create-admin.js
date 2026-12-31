// Creates the first administrator on a live database, which has no sample accounts.
// Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in the environment, then run: npm run create-admin
// Remove ADMIN_PASSWORD from the environment afterwards.
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { cleanText, isValidEmail, passwordProblem } = require('../routes/validate');

async function main() {
    const name = cleanText(process.env.ADMIN_NAME) || 'Administrator';
    const email = cleanText(process.env.ADMIN_EMAIL).toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';

    if (!isValidEmail(email)) throw new Error('Set ADMIN_EMAIL to a valid email address.');
    const problem = passwordProblem(password);
    if (problem) throw new Error(`ADMIN_PASSWORD: ${problem}`);
    if (password === 'Password123!') throw new Error('ADMIN_PASSWORD: do not use the sample password.');

    const [existing] = await db.query('SELECT id FROM USER WHERE LOWER(email) = ?', [email]);
    if (existing.length > 0) throw new Error('An account with this email already exists.');

    await db.query(
        "INSERT INTO USER (full_name, email, password_hash, account_type) VALUES (?, ?, ?, 'Administrator')",
        [name, email, await bcrypt.hash(password, 10)]
    );
    console.log(`Administrator created: ${email}`);
}

main()
    .catch((error) => { console.error(error.message); process.exitCode = 1; })
    .finally(() => db.end());
