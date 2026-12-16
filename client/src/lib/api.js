/**
 * Small wrapper around window.fetch, installed once in index.js, so every
 * existing fetch('/api/...') call automatically:
 *  - sends the department chosen in the admin's department switcher
 *    (the server ignores it for staff, who are locked to their department);
 *  - goes back to the login page when the session has expired.
 */
const DEPARTMENT_KEY = 'ims.departmentId';

export const getSelectedDepartment = () => localStorage.getItem(DEPARTMENT_KEY) || 'all';

export const setSelectedDepartment = (id) => {
  if (!id || id === 'all') localStorage.removeItem(DEPARTMENT_KEY);
  else localStorage.setItem(DEPARTMENT_KEY, id);
};

const isApiCall = (input) => {
  const url = typeof input === 'string' ? input : (input && input.url) || '';
  return url.startsWith('/api/') || url.startsWith(`${window.location.origin}/api/`);
};

export const installApiInterceptor = () => {
  if (window.__imsFetchInstalled) return;
  window.__imsFetchInstalled = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    if (!isApiCall(input)) return originalFetch(input, init);

    const headers = new Headers(init.headers || {});
    const dept = getSelectedDepartment();
    if (dept && dept !== 'all' && !headers.has('X-Department-Id')) headers.set('X-Department-Id', dept);

    const response = await originalFetch(input, { credentials: 'same-origin', ...init, headers });

    const url = typeof input === 'string' ? input : input.url;
    const onAuthPage = ['/', '/login', '/onboard'].includes(window.location.pathname);
    if (response.status === 401 && !url.includes('/api/auth/') && !onAuthPage) {
      window.location.assign('/login?expired=1');
    }
    return response;
  };
};
