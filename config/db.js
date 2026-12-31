const mysql = require('mysql2');
require('dotenv').config();

// Many cloud databases only accept secure connections. Set DB_SSL=true for those.
// The certificate is always checked. DB_SSL_CA is for providers with their own CA certificate.
function sslOptions() {
    if (process.env.DB_SSL !== 'true') return undefined;
    const ca = process.env.DB_SSL_CA;
    return ca ? { ca: ca.replace(/\\n/g, '\n') } : {};
}

const connectionOptions = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: sslOptions(),
};

const pool = mysql.createPool({
    ...connectionOptions,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool.promise();
