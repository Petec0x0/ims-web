/**
 * Loads configuration in this order:
 *   1. Docker secrets (/run/secrets/db_host, /run/secrets/jwt_secret)
 *   2. Real environment variables
 *   3. server/.env
 * If no JWT secret is found anywhere, a random one is generated and saved to
 * server/.env on first start, so every install gets its own secret and no
 * separate "setup" step is needed.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ENV_PATH = path.join(__dirname, '..', '.env');
require('dotenv').config({ path: ENV_PATH });

const readSecret = (name) => {
    const file = `/run/secrets/${name}`;
    try {
        if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
    } catch (e) { /* ignore */ }
    return undefined;
};

const DEFAULT_DB_HOST = 'mongodb://127.0.0.1:27017/ims';
// Secrets that shipped in old versions of setup.c / the README. Treat them as missing.
const KNOWN_WEAK_SECRETS = ['super_secret_pos_key_12345', 'your_jwt_secret_string'];

const appendToEnvFile = (key, value) => {
    let current = '';
    try { current = fs.readFileSync(ENV_PATH, 'utf8'); } catch (e) { /* new file */ }
    const lines = current.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith(`${key}=`));
    lines.push(`${key}=${value}`);
    fs.writeFileSync(ENV_PATH, lines.join('\n') + '\n');
};

process.env.DB_HOST = readSecret('db_host') || process.env.DB_HOST || DEFAULT_DB_HOST;

let jwtSecret = readSecret('jwt_secret') || process.env.JWT_SECRET;
if (!jwtSecret || KNOWN_WEAK_SECRETS.includes(jwtSecret)) {
    jwtSecret = crypto.randomBytes(48).toString('hex');
    try {
        appendToEnvFile('JWT_SECRET', jwtSecret);
        console.log('Generated a new JWT secret in server/.env (users will need to log in again).');
    } catch (e) {
        console.warn('Could not save JWT secret to server/.env; sessions will reset on every restart.', e.message);
    }
}
process.env.JWT_SECRET = jwtSecret;

module.exports = {
    DB_HOST: process.env.DB_HOST,
    JWT_SECRET: process.env.JWT_SECRET,
    PORT: Number(process.env.PORT) || 5000,
    // Set COOKIE_SECURE=true when serving over HTTPS
    COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
    SESSION_HOURS: Number(process.env.SESSION_HOURS) || 12
};
