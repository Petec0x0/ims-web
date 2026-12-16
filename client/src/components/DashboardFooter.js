import React from 'react';
import { useSession } from 'context/SessionContext';

const DashboardFooter = () => {
    const { session } = useSession();
    const organizationName = session && session.organization ? session.organization.organizationName : '';

    return (
        <footer className="bg-white shadow rounded-lg p-4 my-6 mx-4 text-sm text-gray-500 text-center">
            © {new Date().getFullYear()} {organizationName}. All rights reserved.
        </footer>
    )
}

export default DashboardFooter;
