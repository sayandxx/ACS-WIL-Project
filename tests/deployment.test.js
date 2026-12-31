// Checks for running on a live server: proxies, CORS, empty requests, and nothing secret on show.
const fs = require('fs');
const path = require('path');
const { app, request, loginAs, auth, SEED, SEED_PASSWORD } = require('./helpers/api');
const { resetLoginLimits, MAX_FAILURES } = require('../middleware/loginLimiter');
const db = require('../config/db');

const login = (password, ip) => request(app).post('/api/auth/login')
    .set('X-Forwarded-For', ip).send({ email: SEED.business, password });

beforeEach(() => resetLoginLimits());
afterEach(() => app.set('trust proxy', 0));
afterAll(() => db.end());

test('behind a proxy, one visitor cannot lock out another', async () => {
    app.set('trust proxy', 1);
    for (let i = 0; i < MAX_FAILURES; i += 1) await login('wrong', '203.0.113.5');
    expect((await login(SEED_PASSWORD, '203.0.113.5')).status).toBe(429);
    expect((await login(SEED_PASSWORD, '198.51.100.9')).status).toBe(200);
});

test('a visitor cannot dodge the limit by faking extra addresses', async () => {
    app.set('trust proxy', 1);
    for (let i = 0; i < MAX_FAILURES; i += 1) await login('wrong', `10.0.0.${i}, 203.0.113.5`);
    expect((await login(SEED_PASSWORD, '10.0.0.99, 203.0.113.5')).status).toBe(429);
});

test('login with no body gives 400', async () => {
    expect((await request(app).post('/api/auth/login')).status).toBe(400);
});

test('register with no body gives 400', async () => {
    expect((await request(app).post('/api/auth/register')).status).toBe(400);
});

test('admin decision with no body gives 400', async () => {
    const token = await loginAs('admin');
    expect((await request(app).patch('/api/admin/campaigns/4').set(auth(token))).status).toBe(400);
});

test('other websites are not allowed to call the API by default', async () => {
    const res = await request(app).get('/api/campaigns').set('Origin', 'https://other.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
});

test('the login page does not show any sample logins', () => {
    const page = fs.readFileSync(path.join(__dirname, '../frontend/js/views/login.js'), 'utf8');
    expect(page).not.toContain(SEED_PASSWORD);
    expect(page).not.toContain(SEED.admin);
});

test('the live database file has the same tables as schema.sql and no sample accounts', () => {
    const read = (f) => fs.readFileSync(path.join(__dirname, '../database', f), 'utf8');
    const tables = (sql) => sql.match(/CREATE TABLE \w+ \([\s\S]*?\n\);/g);
    expect(tables(read('schema.cloud.sql'))).toEqual(tables(read('schema.sql')));
    expect(read('schema.cloud.sql')).not.toMatch(/INSERT INTO/);
});
