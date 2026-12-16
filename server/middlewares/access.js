const mongoose = require('mongoose');
const { Department } = require('../models');

const isAdmin = (user) => user && (user.role === 'admin' || user.privilegeLevel === 1);

const hasFeature = (user, feature) => isAdmin(user) || (user.permissions || []).includes(feature);

/** Only organization admins may continue. */
const requireAdmin = (req, res, next) => {
    if (!isAdmin(res.locals.user)) {
        return res.status(403).json({ message: 'Only an administrator can do this', error: true });
    }
    next();
};

/** Continue if the user has at least one of the given features. */
const requireFeature = (...features) => (req, res, next) => {
    const user = res.locals.user;
    if (!features.some((f) => hasFeature(user, f))) {
        return res.status(403).json({ message: 'You do not have access to this feature', error: true });
    }
    next();
};

/**
 * Works out which department a request is about and stores it in
 * res.locals.departmentId:
 *  - staff are always locked to their own department;
 *  - admins choose with the `X-Department-Id` header (sent by the client's
 *    department switcher). No header / "all" means every department (null).
 */
const resolveDepartment = async (req, res, next) => {
    const user = res.locals.user;
    try {
        if (!isAdmin(user)) {
            if (!user.departmentId) {
                return res.status(403).json({ message: 'Your account is not assigned to a department. Ask your administrator.', error: true });
            }
            const dept = await Department.findOne({ _id: user.departmentId, organizationId: user.organizationId });
            if (!dept || !dept.active) {
                return res.status(403).json({ message: 'Your department is disabled. Ask your administrator.', error: true });
            }
            res.locals.departmentId = dept._id;
            return next();
        }

        const requested = req.get('X-Department-Id');
        if (!requested || requested === 'all') {
            res.locals.departmentId = null;
            return next();
        }
        if (!mongoose.isValidObjectId(requested)) {
            return res.status(400).json({ message: 'Invalid department', error: true });
        }
        const dept = await Department.findOne({ _id: requested, organizationId: user.organizationId });
        if (!dept) {
            return res.status(400).json({ message: 'Department not found', error: true });
        }
        res.locals.departmentId = dept._id;
        next();
    } catch (err) {
        next(err);
    }
};

/** Mongo filter for department-scoped collections (products, orders, sales). */
const scopeFilter = (res, extra = {}) => {
    const filter = { organizationId: res.locals.user.organizationId, ...extra };
    if (res.locals.departmentId) filter.departmentId = res.locals.departmentId;
    return filter;
};

module.exports = { isAdmin, hasFeature, requireAdmin, requireFeature, resolveDepartment, scopeFilter };
