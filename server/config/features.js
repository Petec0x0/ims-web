/**
 * Dashboard features an admin can grant to a staff user.
 * Admins implicitly have all of them, plus user/department management.
 * Keep the keys in sync with client/src/lib/features.js.
 */
const FEATURES = [
    'overview',   // dashboard statistics
    'pos',        // cart / point of sale
    'sales',      // sales history
    'inventory',  // products & stock
    'customers',
    'suppliers',
    'brands',
    'categories'
];

// What a newly created staff user gets if the admin does not choose
const DEFAULT_STAFF_FEATURES = ['pos'];

module.exports = { FEATURES, DEFAULT_STAFF_FEATURES };
