import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSelectedDepartment, setSelectedDepartment } from 'lib/api';
import { formatMoney } from 'lib/format';

/**
 * Holds the logged-in user, their permissions, organization and departments
 * (loaded from /api/auth/me), plus the admin's selected department.
 */
const SessionContext = createContext(null);

export const SessionProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | unauthenticated | error
  const [departmentId, setDepartmentIdState] = useState(getSelectedDepartment());

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.status === 401) {
        setStatus('unauthenticated');
        return;
      }
      const content = await res.json();
      if (content.error) throw new Error(content.message);
      const data = content.data;
      // Forget a department that no longer exists / is not visible
      const selected = getSelectedDepartment();
      if (data.user.role === 'admin' && selected !== 'all' && !data.departments.some((d) => d._id === selected)) {
        setSelectedDepartment('all');
        setDepartmentIdState('all');
      }
      setSession(data);
      setStatus('ready');
    } catch (e) {
      setStatus('error');
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const changeDepartment = useCallback((id) => {
    setSelectedDepartment(id);
    setDepartmentIdState(id || 'all');
  }, []);

  const value = useMemo(() => {
    const isAdmin = !!session && session.user.role === 'admin';
    const permissions = session ? session.user.permissions : [];
    const currency = (session && session.organization && session.organization.currencySymbol) || '₦';
    // Staff always work in their own department; admins in the one they picked
    const activeDepartmentId = isAdmin ? departmentId : (session && session.user.departmentId);
    const activeDepartment = session
      ? session.departments.find((d) => d._id === activeDepartmentId) || null
      : null;
    return {
      session,
      status,
      refresh,
      isAdmin,
      permissions,
      hasFeature: (key) => isAdmin || permissions.includes(key),
      departmentId: activeDepartmentId || 'all',
      activeDepartment,
      changeDepartment,
      currency,
      money: (n) => formatMoney(n, currency),
    };
  }, [session, status, refresh, departmentId, changeDepartment]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = () => useContext(SessionContext);
