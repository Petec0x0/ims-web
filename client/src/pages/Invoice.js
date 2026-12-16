import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { formatMoney } from 'lib/format';

const formatDate = (date) => {
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/**
 * Receipt for one order. The data comes from the server (not from the window
 * that opened it), so receipts can also be reprinted later from Sales history.
 */
const Invoice = () => {
    const { reference } = useParams();
    const [searchParams] = useSearchParams();
    const autoPrint = searchParams.get('print') === '1';
    const [order, setOrder] = useState(null);
    const [organization, setOrganization] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        (async () => {
            try {
                const [orderRes, meRes] = await Promise.all([
                    fetch(`/api/sales/${encodeURIComponent(reference)}`),
                    fetch('/api/auth/me'),
                ]);
                const orderContent = await orderRes.json();
                const meContent = await meRes.json();
                if (orderContent.error) throw new Error(orderContent.message);
                setOrder(orderContent.data);
                if (!meContent.error) setOrganization(meContent.data.organization);
            } catch (err) {
                setError(err.message || 'Could not load the receipt');
            }
        })();
    }, [reference]);

    useEffect(() => {
        if (order && autoPrint) {
            // give the browser a moment to lay out the receipt
            const t = setTimeout(() => window.print(), 300);
            return () => clearTimeout(t);
        }
    }, [order, autoPrint]);

    if (error) return <p className="p-6 text-center text-red-700">{error}</p>;
    if (!order) return <p className="p-6 text-center text-gray-500">Loading receipt…</p>;

    const currency = (organization && organization.currencySymbol) || '₦';
    const money = (n) => formatMoney(n, currency);
    const dept = order.departmentId || {};
    const address = dept.address || (organization && organization.address) || '';
    const phone = dept.phone || (organization && organization.phone) || '';
    const paid = order.amountPaid || 0;

    return (
        <>
            <div id="receipt-content" className="print-content text-left mx-auto max-w-sm text-sm p-6 overflow-auto">
                <div className="text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className="w-10 h-10 text-white p-2 bg-teal-500 rounded-full inline-block" viewBox="0 0 24 24">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
                    </svg>
                    <h2 className="text-xl font-semibold">{organization ? organization.organizationName : ''}</h2>
                    {dept.name && <p className="font-semibold">{dept.name}</p>}
                    {address && <p>{address}</p>}
                    {phone && <p>Tel: {phone}</p>}
                </div>
                <div className="flex mt-4 text-xs">
                    <div className="flex-grow">No: <span>{order.referenceId}</span></div>
                    <div>{formatDate(order.createdAt)}</div>
                </div>
                {order.salesPersonId && <div className="text-xs">Cashier: {order.salesPersonId.username}</div>}
                <hr className="my-2" />
                <div>
                    <table className="w-full text-xs">
                        <thead>
                            <tr>
                                <th className="py-1 w-1/12 text-center">#</th>
                                <th className="py-1 text-left">Item</th>
                                <th className="py-1 w-2/12 text-center">Qty</th>
                                <th className="py-1 w-3/12 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.sales.map((item, index) => {
                                const name = item.productName || (item.productId ? item.productId.productName : '[Deleted]');
                                const unit = item.unitPrice !== undefined ? item.unitPrice : (item.subTotal / item.quantity);
                                return (
                                    <tr key={item._id || index} className="even:bg-gray-100 odd:bg-gray-200">
                                        <td className="py-2 text-center">{index + 1}</td>
                                        <td className="py-2 text-left">
                                            <span>{name}</span>
                                            <br />
                                            <small>{money(unit)}</small>
                                        </td>
                                        <td className="py-2 text-center">{item.quantity}</td>
                                        <td className="py-2 text-right">{money(item.subTotal)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <hr className="my-2" />
                <div>
                    <div className="flex font-semibold">
                        <div className="flex-grow">TOTAL</div>
                        <div>{money(order.grandTotal)}</div>
                    </div>
                    <div className="flex text-xs font-semibold">
                        <div className="flex-grow">AMOUNT PAID</div>
                        <div>{money(paid)}</div>
                    </div>
                    <hr className="my-2" />
                    <div className="flex text-xs font-semibold">
                        <div className="flex-grow">{paid < order.grandTotal ? 'BALANCE OWED' : 'CHANGE'}</div>
                        <div>{money(Math.abs(paid - order.grandTotal))}</div>
                    </div>
                </div>
                {organization && organization.receiptFooter && (
                    <p className="text-center text-xs mt-4">{organization.receiptFooter}</p>
                )}
            </div>
            <div className="text-center my-4 print:hidden">
                <button type="button" onClick={() => window.print()} className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 mr-2">Print</button>
                <button type="button" onClick={() => window.close()} className="border rounded-lg px-4 py-2">Close</button>
            </div>
        </>
    )
}

export default Invoice;
