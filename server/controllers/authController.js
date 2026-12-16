const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Organization, Department } = require('../models');
const { FEATURES } = require('../config/features');
const { isAdmin } = require('../middlewares/access');
const { recordFailure, clearFailures } = require('../middlewares/loginLimiter');
const { asyncHandler, HttpError, isEmail, MIN_PASSWORD_LENGTH } = require('../utils/helpers');
const config = require('../config/env');

const setSessionCookie = (req, res, user) => {
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
        expiresIn: `${config.SESSION_HOURS}h`
    });
    res.cookie('token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.COOKIE_SECURE || req.secure,
        maxAge: config.SESSION_HOURS * 60 * 60 * 1000
    });
};

/** Everything the client needs to know about the logged-in user. */
const buildSession = async (user) => {
    const admin = isAdmin(user);
    const organization = await Organization.findById(user.organizationId);
    const departments = admin
        ? await Department.find({ organizationId: user.organizationId }).sort({ name: 1 })
        : await Department.find({ _id: user.departmentId, organizationId: user.organizationId });
    return {
        user: {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: admin ? 'admin' : 'staff',
            departmentId: user.departmentId || null,
            permissions: admin ? FEATURES : user.permissions,
            isOwner: !!organization && organization.creatorEmail === user.email
        },
        organization,
        departments
    };
};

/**
 * Creates a new organization, its first department and the admin user.
 */
const onboard = asyncHandler(async (req, res) => {
    const { username, password, organizationName } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!username || !String(username).trim() || !organizationName || !String(organizationName).trim()) {
        throw new HttpError(400, 'Please fill all the fields');
    }
    if (!isEmail(email)) throw new HttpError(400, 'Please enter a valid email address');
    if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    if (await User.exists({ email })) throw new HttpError(409, 'Email address already in use');

    const organization = await Organization.create({
        organizationName: String(organizationName).trim(),
        creatorEmail: email
    });
    const department = await Department.create({
        name: 'Main Store',
        organizationId: organization._id
    });
    await User.create({
        username: String(username).trim(),
        email,
        password: await bcrypt.hash(String(password), 10),
        role: 'admin',
        privilegeLevel: 1,
        departmentId: department._id,
        organizationId: organization._id
    });

    res.status(201).json({ message: 'Onboarded successfully', error: false });
});

const login = asyncHandler(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const user = await User.findOne({ email });
    const matched = user ? await bcrypt.compare(password, user.password) : false;
    if (!user || !matched) {
        recordFailure(req);
        throw new HttpError(401, 'Invalid email or password');
    }
    if (user.active === false) {
        throw new HttpError(403, 'Your account has been disabled. Ask your administrator.');
    }
    clearFailures(req);
    setSessionCookie(req, res, user);

    res.json({
        message: 'Logged in successfully',
        error: false,
        data: await buildSession(user)
    });
});

const logout = (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out', error: false });
};

/** Current session: user, permissions, organization and visible departments. */
const me = asyncHandler(async (req, res) => {
    res.json({ data: await buildSession(res.locals.user), error: false });
});

/** Any logged-in user can change their own password. */
const changePassword = asyncHandler(async (req, res) => {
    const user = res.locals.user;
    const { currentPassword, newPassword } = req.body;
    if (!(await bcrypt.compare(String(currentPassword || ''), user.password))) {
        throw new HttpError(400, 'Current password is incorrect');
    }
    if (!newPassword || String(newPassword).length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    user.password = await bcrypt.hash(String(newPassword), 10);
    await user.save();
    res.json({ message: 'Password changed', error: false });
});

module.exports = { onboard, login, logout, me, changePassword };
