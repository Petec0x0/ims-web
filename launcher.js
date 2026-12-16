/**
 * One-click launcher for store computers (no developer tools needed).
 *
 * Expects this folder layout (the portable bundle):
 *   node/node.exe            portable Node.js
 *   mongodb/bin/mongod.exe   portable MongoDB
 *   server/                  the API, with the built app in server/client/build
 *
 * What it does:
 *   1. starts MongoDB (unless one is already running on port 27017),
 *      waiting until it actually accepts connections instead of sleeping;
 *   2. starts the IMS server (which creates its own secret on first run);
 *   3. opens the browser and prints the address other tills on the network use;
 *   4. when this window is closed or Ctrl+C is pressed, shuts MongoDB down
 *      cleanly so the data files are not left half-written.
 *
 * Run with:  node\node.exe launcher.js     (or double-click "Start IMS.cmd")
 */
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { spawn, exec } = require('child_process');

const ROOT = __dirname;
const DB_PORT = Number(process.env.DB_PORT) || 27017;
const APP_PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.IMS_DB_PATH || path.join(ROOT, 'db_data');
const LOG_DIR = path.join(ROOT, 'logs');
const MONGOD = path.join(ROOT, 'mongodb', 'bin', process.platform === 'win32' ? 'mongod.exe' : 'mongod');

let mongod = null;
let shuttingDown = false;

const log = (msg) => console.log(`[IMS] ${msg}`);

const fail = (msg) => {
    console.error(`\n[IMS] ERROR: ${msg}\n`);
    shutdown(1);
};

const isPortOpen = (port) => new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.setTimeout(1000);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(false));
});

const waitForPort = async (port, timeoutMs) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
        if (await isPortOpen(port)) return true;
        if (mongod && mongod.exitCode !== null) return false;
        await new Promise((r) => setTimeout(r, 500));
    }
    return false;
};

const imsAlreadyRunning = () => new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port: APP_PORT, path: '/api/health', timeout: 1500 }, (res) => {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => resolve(body.includes('"ok"')));
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
});

const openBrowser = (url) => {
    const cmd = process.platform === 'win32' ? `start "" "${url}"`
        : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
    exec(cmd, () => {});
};

const startDatabase = async () => {
    if (await isPortOpen(DB_PORT)) {
        log(`MongoDB is already running on port ${DB_PORT}; using it.`);
        return;
    }
    if (!fs.existsSync(MONGOD)) {
        fail(`MongoDB was not found at ${MONGOD}.\n        Put the portable MongoDB in the "mongodb" folder.`);
        return;
    }
    fs.mkdirSync(DB_PATH, { recursive: true });
    fs.mkdirSync(LOG_DIR, { recursive: true });

    log('Starting database...');
    mongod = spawn(MONGOD, [
        '--dbpath', DB_PATH,
        '--port', String(DB_PORT),
        '--bind_ip', '127.0.0.1', // the database is never exposed to the network
        '--logpath', path.join(LOG_DIR, 'mongod.log'),
        '--logappend'
    ], { stdio: 'ignore', windowsHide: true });

    mongod.on('exit', (code) => {
        if (!shuttingDown) {
            fail(`The database stopped unexpectedly (code ${code}). See logs\\mongod.log for details.`);
        }
    });

    if (!(await waitForPort(DB_PORT, 60000))) {
        fail('The database did not start within 60 seconds. See logs\\mongod.log for details.');
    }
};

const stopDatabase = async () => {
    if (!mongod || mongod.exitCode !== null) return;
    log('Stopping database...');
    try {
        // A clean shutdown command is safer for the data than killing the process
        const mongoose = require(path.join(ROOT, 'server', 'node_modules', 'mongoose'));
        const conn = mongoose.connection.readyState === 1
            ? mongoose.connection
            : await mongoose.createConnection(`mongodb://127.0.0.1:${DB_PORT}/admin`).asPromise();
        await conn.db.admin().command({ shutdown: 1 }).catch(() => {});
    } catch (e) { /* fall through to kill */ }
    await new Promise((resolve) => {
        const timer = setTimeout(() => { try { mongod.kill(); } catch (e) { /* ignore */ } resolve(); }, 8000);
        mongod.once('exit', () => { clearTimeout(timer); resolve(); });
    });
};

async function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    await stopDatabase();
    log('Stopped. You can close this window.');
    process.exit(code);
}

// Ctrl+C, closing the console window (SIGHUP on Windows) and service stop
['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach((sig) => {
    try { process.on(sig, () => shutdown(0)); } catch (e) { /* signal not supported */ }
});

(async () => {
    console.log('==============================================');
    console.log('   IMS - Inventory Management System');
    console.log('   Keep this window open while you use IMS.');
    console.log('   Close it (or press Ctrl+C) to stop IMS.');
    console.log('==============================================\n');

    if (await imsAlreadyRunning()) {
        log('IMS is already running. Opening it in your browser.');
        openBrowser(`http://localhost:${APP_PORT}`);
        setTimeout(() => process.exit(0), 1500);
        return;
    }

    const buildIndex = path.join(ROOT, 'server', 'client', 'build', 'index.html');
    if (!fs.existsSync(buildIndex)) {
        fail('The app has not been built (server\\client\\build is missing).');
        return;
    }

    await startDatabase();
    if (shuttingDown) return;

    process.env.DB_HOST = process.env.DB_HOST || `mongodb://127.0.0.1:${DB_PORT}/ims`;
    process.env.PORT = String(APP_PORT);
    process.chdir(path.join(ROOT, 'server'));

    log('Starting server...');
    const server = require(path.join(ROOT, 'server', 'server.js'));
    await server.start();

    if (await waitForPort(APP_PORT, 30000)) {
        log('Opening IMS in your browser...');
        openBrowser(`http://localhost:${APP_PORT}`);
    }
})().catch((err) => fail(err.stack || err.message));
