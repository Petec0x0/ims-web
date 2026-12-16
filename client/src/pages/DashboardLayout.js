import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Navigate } from "react-router-dom";
import Sidebar from 'components/Sidebar';
import DashboardFooter from 'components/DashboardFooter';
import DashboardHeader from 'components/DashboardHeader';
import { SessionProvider, useSession } from 'context/SessionContext';

const DashboardShell = () => {
    const { status, departmentId, refresh } = useSession();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarHidden, setIsSidebarHidden] = useState(false);

    const toggleSidebar = (state = !isSidebarOpen) => {
        setIsSidebarOpen(state);
    }

    const toggleHideSidebar = () => {
        setIsSidebarHidden(!isSidebarHidden);
    }

    // close the sidebar everytime a new page is opened
    const location = useLocation();
    useEffect(() => {
        toggleSidebar(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key]);

    if (status === 'loading') {
        return <div className="p-10 text-center text-gray-500">Loading…</div>;
    }
    if (status === 'unauthenticated') {
        return <Navigate to="/login" replace />;
    }
    if (status === 'error') {
        return (
            <div className="p-10 text-center text-gray-600">
                <p className="mb-4">Could not reach the server. Make sure IMS is running.</p>
                <button onClick={refresh} className="bg-teal-600 text-white rounded-lg px-4 py-2">Try again</button>
            </div>
        );
    }

    return (
        <div>
            <DashboardHeader
                toggleSidebar={toggleSidebar}
                isSidebarOpen={isSidebarOpen}
                toggleHideSidebar={toggleHideSidebar}
                isSidebarHidden={isSidebarHidden}
            />
            <div className="flex overflow-hidden bg-white pt-16">
                {
                    !isSidebarHidden &&
                    <Sidebar
                        isSidebarOpen={isSidebarOpen}
                    />
                }
                <div onClick={() => toggleSidebar(false)} className={`bg-gray-900 opacity-50 ${isSidebarOpen ? '' : 'hidden'} fixed inset-0 z-10`} id="sidebarBackdrop"></div>
                <div id="main-content" className={`min-h-screen w-full bg-gray-50 relative overflow-y-auto ${!isSidebarHidden ? 'lg:ml-64' : ''}`}>
                    {/* Re-mount the page when the admin switches department so it reloads its data */}
                    <Outlet key={departmentId} />
                    <DashboardFooter />
                </div>
            </div>
        </div>
    )
}

const DashboardLayout = () => (
    <SessionProvider>
        <DashboardShell />
    </SessionProvider>
);

export default DashboardLayout
