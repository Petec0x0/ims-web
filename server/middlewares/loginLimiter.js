/**
 * Small in-memory brute-force guard for the login endpoint
 * (no extra dependency needed for a single-server install).
 * After MAX_FAILURES failed attempts for the same IP+email within WINDOW_MS,
 * further attempts are refused until the window passes.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map();

const keyFor = (req) => `${req.ip}|${String((req.body && req.body.email) || '').trim().toLowerCase()}`;

const prune = () => {
    const now = Date.now();
    for (const [key, entry] of failures) {
        if (now - entry.first > WINDOW_MS) failures.delete(key);
    }
};
setInterval(prune, WINDOW_MS).unref();

const loginLimiter = (req, res, next) => {
    const entry = failures.get(keyFor(req));
    if (entry && entry.count >= MAX_FAILURES && Date.now() - entry.first < WINDOW_MS) {
        return res.status(429).json({
            message: 'Too many failed attempts. Please wait 15 minutes and try again.',
            error: true
        });
    }
    next();
};

const recordFailure = (req) => {
    const key = keyFor(req);
    const entry = failures.get(key);
    if (!entry || Date.now() - entry.first > WINDOW_MS) {
        failures.set(key, { count: 1, first: Date.now() });
    } else {
        entry.count += 1;
    }
};

const clearFailures = (req) => failures.delete(keyFor(req));

module.exports = { loginLimiter, recordFailure, clearFailures };
