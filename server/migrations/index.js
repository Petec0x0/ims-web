/**
 * Start-up data migrations. They are idempotent (safe to run on every start)
 * and only ever add missing fields, so existing installs keep all their data.
 *
 * v2 (departments & roles):
 *  - every organization gets a "Main Store" department if it has none;
 *  - existing products, orders and sales are put in that department;
 *  - orders get the organizationId they were missing (this was why sales
 *    could show up across organizations);
 *  - users get a role, a department and (for old non-admin users) all features,
 *    so nobody loses access they had before;
 *  - the old global unique index on product barcodes is replaced by a
 *    per-department one.
 */
const { Organization, Department, User, Product, Order, Sales } = require('../models');
const { FEATURES } = require('../config/features');

const dropOldProductIndex = async () => {
    try {
        const indexes = await Product.collection.indexes();
        if (indexes.some((i) => i.name === 'referenceId_1')) {
            await Product.collection.dropIndex('referenceId_1');
            console.log('[migration] Dropped old global barcode index');
        }
    } catch (err) {
        // Collection may not exist yet on a fresh install
        if (err.codeName !== 'NamespaceNotFound') console.warn('[migration] Could not inspect product indexes:', err.message);
    }
};

const migrateOrganization = async (org) => {
    let dept = await Department.findOne({ organizationId: org._id }).sort({ createdAt: 1 });
    if (!dept) {
        dept = await Department.create({ name: 'Main Store', organizationId: org._id, address: org.address || '' });
        console.log(`[migration] Created "Main Store" for ${org.organizationName}`);
    }

    // Users: role, department, permissions
    await User.updateMany(
        { organizationId: org._id, role: { $exists: false }, $or: [{ privilegeLevel: 1 }, { email: org.creatorEmail }] },
        { $set: { role: 'admin', privilegeLevel: 1 } }
    );
    await User.updateMany(
        { organizationId: org._id, role: { $exists: false } },
        { $set: { role: 'staff', permissions: FEATURES } }
    );
    await User.updateMany(
        { organizationId: org._id, departmentId: { $exists: false } },
        { $set: { departmentId: dept._id } }
    );

    // Orders created before organizationId existed on the Order model
    const userIds = await User.find({ organizationId: org._id }).distinct('_id');
    await Order.updateMany(
        { organizationId: { $exists: false }, salesPersonId: { $in: userIds } },
        { $set: { organizationId: org._id } }
    );

    // Department for existing stock and sales
    await Product.updateMany({ organizationId: org._id, departmentId: { $exists: false } }, { $set: { departmentId: dept._id } });
    await Order.updateMany({ organizationId: org._id, departmentId: { $exists: false } }, { $set: { departmentId: dept._id } });
    await Sales.updateMany({ organizationId: org._id, departmentId: { $exists: false } }, { $set: { departmentId: dept._id } });
};

const runMigrations = async () => {
    await dropOldProductIndex();
    const orgs = await Organization.find({});
    for (const org of orgs) {
        await migrateOrganization(org);
    }
    // Make sure the new indexes exist
    await Promise.all([Product.syncIndexes(), Department.syncIndexes()]).catch((err) => {
        console.warn('[migration] Index sync warning:', err.message);
    });
};

module.exports = runMigrations;
