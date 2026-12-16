import React, { useEffect, useState } from 'react';
import Stats from 'components/Stats';
import { useSession } from 'context/SessionContext';

/** Admins viewing "All departments" also get a per-department comparison. */
const DepartmentSummary = () => {
    const { money, changeDepartment } = useSession();
    const [rows, setRows] = useState(null);

    useEffect(() => {
        (async () => {
            const res = await fetch('/api/departments');
            const content = await res.json();
            if (!content.error) setRows(content.data);
        })();
    }, []);

    if (!rows) return null;
    return (
        <div className="px-4 md:px-10 py-4">
            <div className="bg-white rounded-xl shadow overflow-x-auto">
                <h2 className="font-semibold px-4 pt-4">Departments</h2>
                <table className="w-full text-sm mt-2">
                    <thead>
                        <tr className="text-xs font-semibold tracking-wide text-left text-gray-500 uppercase border-b bg-gray-50">
                            <th className="px-4 py-3">Department</th>
                            <th className="px-4 py-3">Sales this month</th>
                            <th className="px-4 py-3">Orders</th>
                            <th className="px-4 py-3">Products</th>
                            <th className="px-4 py-3">Low stock</th>
                            <th className="px-4 py-3">Out of stock</th>
                            <th className="px-4 py-3">Users</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((d) => (
                            <tr key={d._id} onClick={() => changeDepartment(d._id)} className="cursor-pointer hover:bg-gray-50" title="Open this department">
                                <td className="px-4 py-3 font-semibold">{d.name}{!d.active && <span className="text-xs text-gray-500"> (disabled)</span>}</td>
                                <td className="px-4 py-3">{money(d.stats.saleThisMonth)}</td>
                                <td className="px-4 py-3">{d.stats.ordersThisMonth}</td>
                                <td className="px-4 py-3">{d.stats.totalProduct}</td>
                                <td className="px-4 py-3 text-yellow-700">{d.stats.lowStockProduct}</td>
                                <td className="px-4 py-3 text-red-700">{d.stats.outOfStockProduct}</td>
                                <td className="px-4 py-3">{d.stats.userCount}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const Overview = () => {
    const { isAdmin, departmentId, activeDepartment } = useSession();
    return (
        <>
            <div className="px-4 md:px-10 pt-4 text-gray-700">
                <h1 className="text-xl font-semibold">
                    {activeDepartment ? activeDepartment.name : 'All departments'}
                </h1>
            </div>
            <Stats />
            {isAdmin && departmentId === 'all' && <DepartmentSummary />}
        </>
    )
}

export default Overview
