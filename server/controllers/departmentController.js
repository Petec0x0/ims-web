const mongoose = require('mongoose');
const { Department, Product, Order, User, Organization } = require('../models');
const { asyncHandler, HttpError } = require('../utils/helpers');

/**
 * Department (store/branch) management and the organization settings.
 * Admin-only (see routes/department.route.js), except getDepartments,
 * which every user can call to see the departments they can access.
 */

const LOW_STOCK_LIMIT = 5;

const findDepartmentInOrg = async (orgId, id) => {
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid department');
    const dept = await Department.findOne({ _id: id, organizationId: orgId });
    if (!dept) throw new HttpError(404, 'Department not found');
    return dept;
};

/** Departments with a quick health summary for the admin overview. */
const getDepartments = asyncHandler(async (req, res) => {
    const orgId = res.locals.user.organizationId;
    const departments = await Department.find({ organizationId: orgId }).sort({ name: 1 }).lean();

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [products, sales, users] = await Promise.all([
        Product.aggregate([
            { $match: { organizationId: orgId } },
            {
                $group: {
                    _id: '$departmentId',
                    totalProduct: { $sum: 1 },
                    lowStockProduct: { $sum: { $cond: [{ $and: [{ $gt: ['$quantity', 0] }, { $lt: ['$quantity', LOW_STOCK_LIMIT] }] }, 1, 0] } },
                    outOfStockProduct: { $sum: { $cond: [{ $lt: ['$quantity', 1] }, 1, 0] } },
                    stockValue: { $sum: { $multiply: [{ $ifNull: ['$quantity', 0] }, { $ifNull: ['$purchasedPrice', 0] }] } }
                }
            }
        ]),
        Order.aggregate([
            { $match: { organizationId: orgId, createdAt: { $gte: monthStart } } },
            { $group: { _id: '$departmentId', saleThisMonth: { $sum: '$grandTotal' }, ordersThisMonth: { $sum: 1 } } }
        ]),
        User.aggregate([
            { $match: { organizationId: orgId } },
            { $group: { _id: '$departmentId', userCount: { $sum: 1 } } }
        ])
    ]);

    const byId = (rows) => Object.fromEntries(rows.map((r) => [String(r._id), r]));
    const p = byId(products);
    const s = byId(sales);
    const u = byId(users);

    const data = departments.map((d) => {
        const id = String(d._id);
        return {
            ...d,
            stats: {
                totalProduct: p[id] ? p[id].totalProduct : 0,
                lowStockProduct: p[id] ? p[id].lowStockProduct : 0,
                outOfStockProduct: p[id] ? p[id].outOfStockProduct : 0,
                stockValue: p[id] ? p[id].stockValue : 0,
                saleThisMonth: s[id] ? s[id].saleThisMonth : 0,
                ordersThisMonth: s[id] ? s[id].ordersThisMonth : 0,
                userCount: u[id] ? u[id].userCount : 0
            }
        };
    });

    res.json({ data, error: false });
});

const readFields = (body) => ({
    name: body.name !== undefined ? String(body.name).trim() : undefined,
    address: body.address !== undefined ? String(body.address).trim() : undefined,
    phone: body.phone !== undefined ? String(body.phone).trim() : undefined
});

const addDepartment = asyncHandler(async (req, res) => {
    const orgId = res.locals.user.organizationId;
    const { name, address, phone } = readFields(req.body);
    if (!name) throw new HttpError(400, 'Department name is required');
    if (await Department.exists({ organizationId: orgId, name })) {
        throw new HttpError(409, 'A department with this name already exists');
    }
    const dept = await Department.create({ name, address, phone, organizationId: orgId });
    res.status(201).json({ message: 'Department created', data: dept, error: false });
});

const updateDepartment = asyncHandler(async (req, res) => {
    const orgId = res.locals.user.organizationId;
    const dept = await findDepartmentInOrg(orgId, req.params.id);
    const { name, address, phone } = readFields(req.body);

    if (name !== undefined) {
        if (!name) throw new HttpError(400, 'Department name is required');
        if (name !== dept.name && await Department.exists({ organizationId: orgId, name })) {
            throw new HttpError(409, 'A department with this name already exists');
        }
        dept.name = name;
    }
    if (address !== undefined) dept.address = address;
    if (phone !== undefined) dept.phone = phone;
    if (req.body.active !== undefined) {
        if (!req.body.active) {
            const activeCount = await Department.countDocuments({ organizationId: orgId, active: true });
            if (dept.active && activeCount <= 1) throw new HttpError(400, 'You need at least one active department');
        }
        dept.active = !!req.body.active;
    }
    await dept.save();
    res.json({ message: 'Department updated', data: dept, error: false });
});

/** Only empty departments can be deleted, so no stock or sales history is lost. */
const deleteDepartment = asyncHandler(async (req, res) => {
    const orgId = res.locals.user.organizationId;
    const dept = await findDepartmentInOrg(orgId, req.params.id);
    const [hasProducts, hasOrders, hasUsers] = await Promise.all([
        Product.exists({ departmentId: dept._id }),
        Order.exists({ departmentId: dept._id }),
        User.exists({ departmentId: dept._id })
    ]);
    if (hasProducts || hasOrders || hasUsers) {
        throw new HttpError(400, 'This department still has products, sales or users. Move them or disable the department instead.');
    }
    await dept.deleteOne();
    res.json({ message: 'Department deleted', error: false });
});

const updateOrganization = asyncHandler(async (req, res) => {
    const org = await Organization.findById(res.locals.user.organizationId);
    if (!org) throw new HttpError(404, 'Organization not found');
    const fields = ['organizationName', 'address', 'phone', 'receiptFooter', 'currencySymbol'];
    for (const field of fields) {
        if (req.body[field] !== undefined) org[field] = String(req.body[field]).trim();
    }
    if (!org.organizationName) throw new HttpError(400, 'Organization name is required');
    if (!org.currencySymbol) org.currencySymbol = '₦';
    await org.save();
    res.json({ message: 'Settings saved', data: org, error: false });
});

module.exports = { getDepartments, addDepartment, updateDepartment, deleteDepartment, updateOrganization };
