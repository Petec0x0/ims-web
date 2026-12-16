const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { User, Department, Organization, Order } = require('../models');
const { FEATURES, DEFAULT_STAFF_FEATURES } = require('../config/features');
const { asyncHandler, HttpError, isEmail, MIN_PASSWORD_LENGTH } = require('../utils/helpers');

/**
 * User management. Every route here is admin-only (see routes/user.route.js).
 */

const cleanPermissions = (permissions) => {
    if (!Array.isArray(permissions)) return null;
    return [...new Set(permissions.filter((p) => FEATURES.includes(p)))];
};

const findDepartment = async (orgId, departmentId) => {
    if (!departmentId || !mongoose.isValidObjectId(departmentId)) return null;
    return Department.findOne({ _id: departmentId, organizationId: orgId });
};

const findUserInOrg = async (orgId, userId) => {
    if (!mongoose.isValidObjectId(userId)) throw new HttpError(400, 'Invalid user');
    const user = await User.findOne({ _id: userId, organizationId: orgId });
    if (!user) throw new HttpError(404, 'User not found');
    return user;
};

const getUsers = asyncHandler(async (req, res) => {
    const admin = res.locals.user;
    const filter = { organizationId: admin.organizationId };
    if (req.query.departmentId && mongoose.isValidObjectId(req.query.departmentId)) {
        filter.departmentId = req.query.departmentId;
    }
    const users = await User.find(filter).populate('departmentId', 'name').sort({ username: 1 });
    res.json({ data: users, error: false });
});

const addUser = asyncHandler(async (req, res) => {
    const admin = res.locals.user;
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = req.body.role === 'admin' ? 'admin' : 'staff';

    if (!username) throw new HttpError(400, 'Name is required');
    if (!isEmail(email)) throw new HttpError(400, 'Please enter a valid email address');
    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    const department = await findDepartment(admin.organizationId, req.body.departmentId);
    if (role === 'staff' && !department) throw new HttpError(400, 'Choose the department this user works in');
    if (await User.exists({ email })) throw new HttpError(409, 'Email address already in use');

    const user = await User.create({
        username,
        email,
        password: await bcrypt.hash(password, 10),
        role,
        privilegeLevel: role === 'admin' ? 1 : 2,
        permissions: cleanPermissions(req.body.permissions) || DEFAULT_STAFF_FEATURES,
        departmentId: department ? department._id : undefined,
        organizationId: admin.organizationId
    });

    res.status(201).json({ message: 'User created successfully', data: user, error: false });
});

const updateUser = asyncHandler(async (req, res) => {
    const admin = res.locals.user;
    const user = await findUserInOrg(admin.organizationId, req.params.id);
    const organization = await Organization.findById(admin.organizationId);
    const isSelf = user._id.equals(admin._id);
    const isOwner = organization && organization.creatorEmail === user.email;

    if (req.body.username !== undefined) {
        const username = String(req.body.username).trim();
        if (!username) throw new HttpError(400, 'Name is required');
        user.username = username;
    }

    if (req.body.role !== undefined) {
        const role = req.body.role === 'admin' ? 'admin' : 'staff';
        if (role !== user.role && (isSelf || isOwner)) {
            throw new HttpError(400, isSelf ? 'You cannot change your own role' : 'The organization owner must stay an admin');
        }
        user.role = role;
        user.privilegeLevel = role === 'admin' ? 1 : 2;
    }

    if (req.body.active !== undefined) {
        const active = !!req.body.active;
        if (!active && (isSelf || isOwner)) {
            throw new HttpError(400, isSelf ? 'You cannot disable your own account' : 'The organization owner cannot be disabled');
        }
        user.active = active;
    }

    if (req.body.departmentId !== undefined) {
        const department = await findDepartment(admin.organizationId, req.body.departmentId);
        if (!department && user.role === 'staff') throw new HttpError(400, 'Choose a valid department');
        user.departmentId = department ? department._id : undefined;
    }

    if (req.body.permissions !== undefined) {
        const permissions = cleanPermissions(req.body.permissions);
        if (!permissions) throw new HttpError(400, 'Invalid permissions');
        user.permissions = permissions;
    }

    if (req.body.password) {
        if (String(req.body.password).length < MIN_PASSWORD_LENGTH) {
            throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
        }
        user.password = await bcrypt.hash(String(req.body.password), 10);
    }

    if (user.role === 'staff' && !user.departmentId) {
        throw new HttpError(400, 'Staff users must belong to a department');
    }

    await user.save();
    await user.populate('departmentId', 'name');
    res.json({ message: 'User updated', data: user, error: false });
});

/** Delete a user who never recorded a sale; otherwise ask the admin to disable them. */
const deleteUser = asyncHandler(async (req, res) => {
    const admin = res.locals.user;
    const user = await findUserInOrg(admin.organizationId, req.params.id);
    const organization = await Organization.findById(admin.organizationId);
    if (user._id.equals(admin._id)) throw new HttpError(400, 'You cannot delete your own account');
    if (organization && organization.creatorEmail === user.email) {
        throw new HttpError(400, 'The organization owner cannot be deleted');
    }
    if (await Order.exists({ salesPersonId: user._id })) {
        throw new HttpError(400, 'This user has recorded sales. Disable the account instead so the sales history is kept.');
    }
    await user.deleteOne();
    res.json({ message: 'User deleted', error: false });
});

module.exports = { getUsers, addUser, updateUser, deleteUser };
