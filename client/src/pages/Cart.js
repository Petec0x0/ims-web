import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProgressBar from 'components/ProgressBar';
import Alert from 'components/Alert';
import { SelectDepartmentNotice } from 'components/Guards';
import { useSession } from 'context/SessionContext';

const Cart = () => {
    const baseUrl = `${window.location.origin}`;
    let navigate = useNavigate();
    const { money, isAdmin, departmentId } = useSession();
    const [queryItems, setQueryItems] = useState([]);
    const [queryString, setQueryString] = useState('');
    const [notice, setNotice] = useState(null);
    const searchRef = useRef(null);
    const latestQuery = useRef('');

    const handleSearchItem = (e) => {
        const query = e.target.value;
        setQueryString(query);
        latestQuery.current = query;
        // exit function if query is empty
        if (!query.trim()) {
            setQueryItems([]);
            return false;
        }

        // send a get request to the server to fetch products
        (async () => {
            const rawResponse = await fetch(`/api/products/search?query=${encodeURIComponent(query)}`);
            const content = await rawResponse.json();
            // ignore answers to older keystrokes
            if (latestQuery.current !== query) return;
            if (content.error) {
                setNotice({ color: 'red', text: content.message });
            } else {
                setQueryItems([...content.data]);
            }
        })();
    }

    const [cartItems, setCartItems] = useState({});

    const clampCount = (value, stock) => {
        const n = Math.floor(Number(value));
        if (!Number.isFinite(n) || n < 1) return 1;
        return Math.min(n, Math.max(stock, 1));
    };

    const handleAddToCart = (item) => {
        // empty query items list
        setQueryItems([]);
        setQueryString('');
        latestQuery.current = '';
        setCartItems((current) => {
            const existing = current[item._id];
            // scanning/selecting the same item again adds one more
            const count = existing ? clampCount(Number(existing.count) + 1, item.quantity) : 1;
            if (existing && Number(existing.count) >= item.quantity) {
                setNotice({ color: 'red', text: `Only ${item.quantity} "${item.productName}" in stock` });
            }
            return { ...current, [item._id]: { ...item, count } };
        });
        if (searchRef.current) searchRef.current.focus();
    }

    const cartTotalAmount = Object.values(cartItems).reduce((prev, item) => (
        prev + (item.sellingPrice * (Number(item.count) || 0))
    ), 0);

    const handleItemCountChange = (event, _id) => {
        // allow an empty box while typing; fixed on blur
        const raw = event.target.value;
        setCartItems({
            ...cartItems,
            [_id]: {
                ...cartItems[_id],
                count: raw === '' ? '' : clampCount(raw, cartItems[_id].quantity)
            }
        });
    }

    const handleLeaveCountChange = (event, _id) => {
        setCartItems({
            ...cartItems,
            [_id]: {
                ...cartItems[_id],
                count: clampCount(event.target.value, cartItems[_id].quantity)
            }
        });
    }

    const handleRemoveFromCart = (_id) => {
        // destructure assignment
        const { [_id]: value, ...otherItems } = cartItems;
        setCartItems({ ...otherItems });
    }

    // for storing customers paid amount
    const [paidAmount, setPaidAmount] = useState('');
    const handlePaidAmount = (e) => {
        setPaidAmount(e.target.value);
    }
    const paid = Number(paidAmount) || 0;

    // for monitoring when a http request is sent
    const [submitted, setSubmitted] = useState(false);

    const handleSaveOrder = (e) => {
        e.preventDefault();
        // make sure cartItems is not empty before continuing
        if (!Object.values(cartItems).length || submitted) {
            return false;
        }
        if (paidAmount !== '' && paid < cartTotalAmount && !window.confirm('The amount paid is less than the total. Save anyway?')) {
            return false;
        }

        // Prices and totals are calculated by the server
        const sales = Object.values(cartItems).map(item => ({
            productId: item._id,
            quantity: clampCount(item.count, item.quantity),
        }));

        // open the receipt window now (inside the click) so popup blockers allow it
        const receiptWindow = window.open('', '', 'left=0,top=0,width=420,height=800,toolbar=0,scrollbars=1,status=0');

        setSubmitted(true);
        (async () => {
            let content;
            try {
                const rawResponse = await fetch('/api/sales', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ sales, amountPaid: paidAmount === '' ? cartTotalAmount : paid })
                });
                content = await rawResponse.json();
            } catch (err) {
                content = { error: true, message: 'Could not reach the server. The sale was not saved.' };
            }
            setSubmitted(false);
            if (content.error) {
                if (receiptWindow) receiptWindow.close();
                setNotice({ color: 'red', text: content.message });
                return;
            }
            const receiptUrl = `${baseUrl}/invoice/${encodeURIComponent(content.data.referenceId)}?print=1`;
            if (receiptWindow) {
                receiptWindow.location.href = receiptUrl;
            } else {
                navigate(`/invoice/${encodeURIComponent(content.data.referenceId)}?print=1`);
            }
            setNotice({ color: 'green', text: `Sale ${content.data.referenceId} saved (${money(content.data.grandTotal)}).` });
            setCartItems({});
            setPaidAmount('');
        })();
    }

    const handleBarcodeScanned = async (scannedBarcode) => {
        const code = scannedBarcode.trim();
        if (!code) return;
        const rawResponse = await fetch(`/api/products/find?referenceId=${encodeURIComponent(code)}`);
        const content = await rawResponse.json();
        if (content.error) {
            setNotice({ color: 'red', text: content.message });
        } else if (content.data) {
            if (content.data.quantity < 1) {
                setNotice({ color: 'red', text: `"${content.data.productName}" is out of stock` });
                setQueryString('');
                setQueryItems([]);
            } else {
                handleAddToCart(content.data);
            }
        } else if (queryItems.length === 1) {
            // typed a name and pressed Enter with a single match
            handleAddToCart(queryItems[0]);
        } else if (queryItems.length === 0) {
            setNotice({ color: 'red', text: `No product found for "${code}"` });
        }
    };

    // Barcode scanners type the code and press Enter in the search box
    const handleSearchKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleBarcodeScanned(queryString);
        }
    };

    useEffect(() => {
        if (searchRef.current) searchRef.current.focus();
    }, []);

    if (isAdmin && departmentId === 'all') {
        return <SelectDepartmentNotice action="sell from that store" />;
    }

    return (
        <div className="px-4 py-1">

            <div className="bg-gray-50 py-1 flex flex-col items-center justify-center overflow-hidden">
                <input
                    ref={searchRef}
                    onChange={handleSearchItem}
                    onKeyDown={handleSearchKeyDown}
                    value={queryString}
                    aria-label="Search product or scan barcode"
                    type="search" placeholder="Search a product or scan a barcode..."
                    className="py-3 px-4 w-full rounded shadow font-thin focus:outline-none focus:shadow-lg focus:shadow-slate-200 duration-100 shadow-gray-100 lg:w-1/2" />

                {notice && (
                    <div className="w-full lg:w-1/2 mt-2" onClick={() => setNotice(null)}>
                        <Alert errorMsg={notice.text} color={notice.color} />
                    </div>
                )}
                <ul className="w-full lg:w-1/2">
                    {
                        // map through returned searched items
                        queryItems.map((item, index) => {
                            return (
                                <li key={index}
                                    onClick={() => handleAddToCart(item)}
                                    className="cursor-pointer w-full text-gray-700 p-4 mt-2 bg-white hover:bg-teal-50 flex justify-between">
                                    <span>{item.productName}</span>
                                    <span className="text-sm text-gray-500">{money(item.sellingPrice)} · {item.quantity} in stock</span>
                                </li>
                            )
                        })
                    }
                </ul>
            </div>

            <form className="grid grid-cols-12 gap-5 bg-white rounded-lg p-2 xs:p-5" action="#">
                <div className="col-span-12 lg:col-span-8">
                    {/* <!-- Element Responsive --> */}
                    {
                        Object.values(cartItems).map((item, index) => {
                            return (
                                <div key={index} className="flex flex-col xs:flex-row lg:hidden gap-2 w-full p-2 transition-all-300 hover:bg-gray-100">
                                    <div className="content flex items-center">
                                        <div className="flex items-center">
                                            <div className="border rounded-lg h-[30px] w-[30px] min-w-[30px] overflow-hidden">
                                                <span >
                                                    <img className="w-full h-full object-cover" src={`${baseUrl}/${item.thumbnailPath}`} alt="product" />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-2 w-full">
                                        <div className="flex flex-col gap-2 w-full">
                                            <div className="content">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-light xs:hidden">{item.productName}</span>
                                                    <span className="font-bold clamp-2 break-all" >{item.productName}</span>
                                                </div>
                                            </div>
                                            <div className="content">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-light lg:hidden">Unit Price</span>
                                                    <div className="flex gap-2 items-center">
                                                        <span className="font-bold text-primary">{money(item.sellingPrice)}</span>
                                                        <small className="text-xs text-gray-500">{item.quantity} in stock</small>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="content">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-light">Subtotal</span>
                                                    <span className="font-bold text-primary">{money(item.sellingPrice * (Number(item.count) || 0))}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="content flex items-center">
                                            <div className="flex items-center gap-x-4 gap-y-1">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-light">Quantity</span>
                                                    <div className="quantity inline-flex bg-white rounded-lg shadow">
                                                        <input
                                                            onBlur={(e) => handleLeaveCountChange(e, item._id)}
                                                            onChange={(e) => handleItemCountChange(e, item._id)}
                                                            className="quantity-value input-number w-12 text-center text-lg p-1 bg-transparent text-gray-400 border-none focus:ring-0 focus:border-none"
                                                            type="number"
                                                            min="1"
                                                            max={item.quantity}
                                                            value={item.count} />
                                                    </div>
                                                </div>
                                                <div onClick={() => handleRemoveFromCart(item._id)} className="tippy tippy-remove text-slate-400 hover:text-primary cursor-pointer transition-all-300">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-trash fill-current" viewBox="0 0 16 16">
                                                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z" />
                                                        <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    }

                    {/* <!-- Element Desktop --> */}
                    <div className="overflow-x-auto hidden lg:block">
                        <table className="w-full min-w-[800px] text-left table-auto">
                            <thead>
                                <tr>
                                    <th></th>
                                    <th className="p-2">Product Name</th>
                                    <th className="p-2">Unit Price</th>
                                    <th className="p-2">Quantity</th>
                                    <th className="p-2">Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {
                                    Object.values(cartItems).map((item, index) => {
                                        return (
                                            <tr key={index} className="hover:bg-gray-100">
                                                <td className="p-2">
                                                    <div className="border rounded-lg h-[30px] w-[30px] min-w-[30px] overflow-hidden">
                                                        <span >
                                                            <img className="w-full h-full object-cover" src={`${baseUrl}/${item.thumbnailPath}`} alt={item.productName} />
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="p-2">
                                                    <span className="font-bold clamp-2 break-all" >{item.productName}</span>
                                                </td>
                                                <td className="p-2">
                                                    <span className="font-bold text-primary">{money(item.sellingPrice)}</span>
                                                    <span className="block text-xs text-gray-500">{item.quantity} in stock</span>
                                                </td>
                                                <td className="p-2">
                                                    <div className="quantity inline-flex bg-white rounded-lg shadow">
                                                        <input
                                                            onBlur={(e) => handleLeaveCountChange(e, item._id)}
                                                            onChange={(e) => handleItemCountChange(e, item._id)}
                                                            className="quantity-value input-number w-12 text-center text-lg p-1 bg-transparent text-gray-400 border-none focus:ring-0 focus:border-none"
                                                            type="number"
                                                            min="1"
                                                            max={item.quantity}
                                                            value={item.count} />
                                                    </div>
                                                </td>
                                                <td className="p-2">
                                                    <span className="font-bold text-primary">{money(item.sellingPrice * (Number(item.count) || 0))}</span>
                                                </td>
                                                <td className="p-2">
                                                    <div onClick={() => handleRemoveFromCart(item._id)} className="tippy tippy-remove btn-delete text-slate-400 hover:text-primary transition-all-300">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-trash fill-current" viewBox="0 0 16 16">
                                                            <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z" />
                                                            <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z" />
                                                        </svg>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })
                                }
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="col-span-12 lg:col-span-4">
                    <div className="border-2 rounded-lg p-4">
                        <span className="font-bold text-lg text-center inline-block mb-10">Summary of your purchase:</span>
                        <div className="py-4">
                            <div className="flex justify-between my-2">
                                <span>Subtotal:</span>
                                <span>{money(cartTotalAmount)}</span>
                            </div>
                        </div>
                        <div className="uppercase flex justify-between font-bold text-xl py-4 border-t-2 border-gray-200">
                            <span>Total:</span>
                            <span>{money(cartTotalAmount)}</span>
                        </div>
                        <label htmlFor="payAmount" className="text-sm text-gray-600">Amount paid by customer</label>
                        <input onChange={handlePaidAmount} value={paidAmount} placeholder={`${cartTotalAmount}`} type="number" min="0" step="any" inputMode="decimal" id="payAmount" name="payAmount" className="appearance-none block w-full border border-gray-300 rounded-lg h-10 px-4 mb-2" />
                        {paidAmount !== '' && (
                            <div className={`flex justify-between my-2 font-semibold ${paid < cartTotalAmount ? 'text-red-600' : 'text-green-700'}`}>
                                <span>{paid < cartTotalAmount ? 'Still owed:' : 'Change:'}</span>
                                <span>{money(Math.abs(paid - cartTotalAmount))}</span>
                            </div>
                        )}
                        {
                            // show the progress bar if data is submited and being processed
                            (submitted) ? (
                                <ProgressBar />
                            ) : ""
                        }
                        <button onClick={handleSaveOrder} disabled={submitted || !Object.values(cartItems).length} className="btn-view-shopping-cart btn-effect flex justify-center items-center w-full p-2 bg-primary disabled:opacity-50 rounded-lg transition-all-300 mt-2">
                            <span className="font-bold uppercase text-white">Save & print receipt</span>
                        </button>
                    </div>
                </div>
            </form>

        </div>
    )
}

export default Cart;