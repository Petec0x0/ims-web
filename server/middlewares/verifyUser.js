const jwt = require('jsonwebtoken');
const { User } = require('../models');

/**
 * Authenticates the request from the httpOnly `token` cookie.
 * The user is re-read from the database on every request, so disabling a
 * user or changing their permissions takes effect immediately.
 */
const verifyUser = async (req, res, next) => {
    const token = req.cookies && req.cookies.token;
    if (!token) {
        return res.status(401).json({ message: 'Please log in', error: true });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = decoded.sub ? await User.findById(decoded.sub) : null;
        if (!user || user.active === false) {
            res.clearCookie('token');
            return res.status(401).json({ message: 'Session invalid', error: true });
        }
        res.locals.user = user;
        next();
    } catch (err) {
        res.clearCookie('token');
        return res.status(401).json({ message: 'Session expired, please log in again', error: true });
    }
};

module.exports = verifyUser;
