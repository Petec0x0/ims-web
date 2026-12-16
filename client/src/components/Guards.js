import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSession } from 'context/SessionContext';
import { homePathFor } from 'lib/features';

const NoAccess = () => (
  <div className="p-10 text-center text-gray-600">
    <h2 className="text-xl font-semibold mb-2">No access</h2>
    <p>You don't have access to this page. Ask your administrator if you need it.</p>
  </div>
);

export const RequireFeature = ({ feature, children }) => {
  const { hasFeature } = useSession();
  return hasFeature(feature) ? children : <NoAccess />;
};

export const RequireAdmin = ({ children }) => {
  const { isAdmin } = useSession();
  return isAdmin ? children : <NoAccess />;
};

/** /dashboard sends each user to the first page they can use (e.g. cashiers to the POS). */
export const DashboardHome = () => {
  const { permissions } = useSession();
  return <Navigate to={homePathFor(permissions)} replace />;
};

/** Shown on pages that need one store (POS, adding stock) while an admin views "All departments". */
export const SelectDepartmentNotice = ({ action = 'continue' }) => (
  <div className="m-4 p-4 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm">
    You are viewing <strong>all departments</strong>. Pick a department in the top bar to {action}.
  </div>
);
