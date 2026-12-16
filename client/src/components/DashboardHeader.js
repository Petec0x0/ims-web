import React from 'react';
import { Link } from 'react-router-dom';
import { useSession } from 'context/SessionContext';

const DashboardHeader = ({ toggleSidebar, isSidebarOpen, toggleHideSidebar, isSidebarHidden }) => {
    const { session, isAdmin, hasFeature, departmentId, changeDepartment, activeDepartment } = useSession();
    const organizationName = session.organization ? session.organization.organizationName : '';

    return (
        <nav className="bg-white border-b border-gray-200 fixed z-30 w-full">
            <div className="px-3 py-3 lg:px-5 lg:pl-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center justify-start">
                        <button onClick={() => toggleSidebar()} id="toggleSidebarMobile" aria-expanded="true" aria-controls="sidebar" className="lg:hidden mr-2 text-gray-600 hover:text-gray-900 cursor-pointer p-2 hover:bg-gray-100 focus:bg-gray-100 focus:ring-2 focus:ring-gray-100 rounded">
                            <svg id="toggleSidebarMobileHamburger" className={`w-6 h-6 ${isSidebarOpen ? 'hidden' : ''}`} fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd"></path>
                            </svg>
                            <svg id="toggleSidebarMobileClose" className={`w-6 h-6 ${isSidebarOpen ? '' : 'hidden'}`} fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path>
                            </svg>
                        </button>
                        <Link to="/dashboard" className="text-xl font-bold flex items-center lg:ml-2.5">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className="w-10 h-10 text-white p-2 bg-teal-500 rounded-full" viewBox="0 0 24 24">
                                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
                            </svg>
                            <span className="ml-2 text-primary font-bold text-xl">{organizationName}</span>
                        </Link>
                    </div>
                    <div className="items-center flex">
                        {
                            isAdmin ? (
                                <label className="flex items-center text-sm text-gray-600">
                                    <span className="hidden md:inline mr-2">Department</span>
                                    <select
                                        aria-label="Department"
                                        value={departmentId}
                                        onChange={(e) => changeDepartment(e.target.value)}
                                        className="border border-gray-300 rounded-lg px-2 py-2 bg-white max-w-[10rem] md:max-w-none"
                                    >
                                        <option value="all">All departments</option>
                                        {session.departments.map((d) => (
                                            <option key={d._id} value={d._id}>{d.name}{d.active ? '' : ' (disabled)'}</option>
                                        ))}
                                    </select>
                                </label>
                            ) : (
                                <span className="hidden sm:inline text-sm text-gray-600">{activeDepartment ? activeDepartment.name : ''}</span>
                            )
                        }
                        <span className="hidden md:inline ml-4 text-sm text-gray-500" title={session.user.email}>
                            {session.user.username} · {isAdmin ? 'Admin' : 'Staff'}
                        </span>
                        {hasFeature('pos') &&
                        <Link to="cart" title="Point of sale" className="inline-flex ml-5 text-white bg-teal-600 hover:bg-teal-700 focus:ring-4 focus:ring-teal-200 font-medium rounded-lg text-sm px-5 py-2.5 text-center items-center mr-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mx-1" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                            </svg>
                        </Link>}
                        <button type="button" onClick={toggleHideSidebar} className="hidden lg:inline-flex ml-5 text-white bg-teal-600 hover:bg-teal-700 focus:ring-4 focus:ring-teal-200 font-medium rounded-lg text-sm px-5 py-2.5 text-center items-center mr-3">
                            {isSidebarHidden ? 'Show Sidebar' : 'Hide Sidebar'}
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    )
}

export default DashboardHeader;