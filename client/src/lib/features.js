/**
 * Dashboard features an admin can grant to staff.
 * Keep the keys in sync with server/config/features.js.
 */
export const FEATURES = [
  { key: 'overview', label: 'Dashboard', path: 'overview', description: 'Sales and stock statistics' },
  { key: 'pos', label: 'Point of sale', path: 'cart', description: 'Sell items and print receipts' },
  { key: 'sales', label: 'Sales history', path: 'sales', description: 'View past sales' },
  { key: 'inventory', label: 'Inventory', path: 'inventory', description: 'Add, edit and delete products and stock' },
  { key: 'customers', label: 'Customers', path: 'customers', description: 'Manage customers' },
  { key: 'suppliers', label: 'Suppliers', path: 'suppliers', description: 'Manage suppliers' },
  { key: 'brands', label: 'Brands', path: 'brands', description: 'Manage brands' },
  { key: 'categories', label: 'Categories', path: 'categories', description: 'Manage categories' },
];

/** First page a user is allowed to open after logging in. */
export const homePathFor = (permissions = []) => {
  const first = FEATURES.find((f) => permissions.includes(f.key));
  return first ? `/dashboard/${first.path}` : '/dashboard/account';
};
