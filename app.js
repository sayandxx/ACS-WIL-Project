const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const campaignRoutes = require('./routes/campaigns');
const promotionRoutes = require('./routes/promotions');
const adminRoutes = require('./routes/admin');

const app = express();

// Middleware
// Cloud hosts pass every visitor through a proxy. Trusting it lets req.ip be the visitor's own
// address, so the wrong-password limit doesn't treat everyone as one person.
// Never trust more proxies than there really are, or visitors could fake their address.
const defaultProxies = process.env.NODE_ENV === 'production' ? 1 : 0;
const proxies = Number(process.env.TRUST_PROXY || defaultProxies);
app.set('trust proxy', Number.isInteger(proxies) && proxies >= 0 ? proxies : defaultProxies);
app.disable('x-powered-by');

// The frontend is on the same site as the API, so other websites are only allowed if listed here
if (process.env.CORS_ORIGIN) {
    app.use(cors({ origin: process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) }));
}
app.use(express.json()); // Allows your server to accept JSON payloads

// A request with no JSON body gets an empty one, so the routes answer 400 instead of crashing
app.use((req, res, next) => {
    if (req.body === undefined || req.body === null) req.body = {};
    next();
});

// A simple health check, handy for testing the server is up
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/admin', adminRoutes);

// Unknown /api/... routes get a JSON 404 instead of an HTML page
app.use('/api', (req, res) => {
    res.status(404).json({ message: 'Not found' });
});

// Serve the frontend files (css, js), so the whole app runs at http://localhost:3002
const FRONTEND = path.join(__dirname, 'frontend');
app.use(express.static(FRONTEND));

// Single page app: any page address (/, /login, /causes/5, /dashboard...) gets the same
// index.html, and the frontend router shows the right view. Addresses that look like
// files (/js/missing.js) still get a normal 404, so typos in file paths are easy to spot.
app.use((req, res, next) => {
    if (req.method !== 'GET' || path.extname(req.path) !== '') return next();
    res.sendFile(path.join(FRONTEND, 'index.html'));
});

// Bad JSON in a request body gives a clear 400 instead of a crash
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Request body must be valid JSON.' });
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ message: 'Something went wrong, please try again' });
});

module.exports = app;
