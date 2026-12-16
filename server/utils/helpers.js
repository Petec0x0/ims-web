/** Escape user input before putting it in a RegExp (prevents ReDoS / regex injection). */
const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wrap an async controller so thrown errors go to the error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Error with an HTTP status that the error handler will send to the client. */
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const isEmail = (value) => typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const MIN_PASSWORD_LENGTH = 6;

const toNumber = (value, { min = -Infinity, integer = false } = {}) => {
    const n = Number(value);
    if (value === '' || value === null || value === undefined || !Number.isFinite(n)) return NaN;
    if (integer && !Number.isInteger(n)) return NaN;
    if (n < min) return NaN;
    return n;
};

/** Round money to 2 decimal places. */
const money = (n) => Math.round(n * 100) / 100;

module.exports = { escapeRegex, asyncHandler, HttpError, isEmail, MIN_PASSWORD_LENGTH, toNumber, money };
