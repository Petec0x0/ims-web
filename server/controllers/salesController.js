const mongoose = require('mongoose');
const { Order, Sales, Product, Customer } = require('../models');
const { scopeFilter } = require('../middlewares/access');
const { asyncHandler, HttpError, toNumber, money } = require('../utils/helpers');

/**
 * Records a sale. Prices and totals are always computed on the server from
 * the product records, so a modified client cannot change what is charged,
 * and stock is decremented atomically so it can never go below zero.
 */
const addSales = asyncHandler(async (req, res) => {
    const user = res.locals.user;
    const departmentId = res.locals.departmentId;
    if (!departmentId) throw new HttpError(400, 'Select a department (top bar) before selling');

    const items = Array.isArray(req.body.sales) ? req.body.sales : [];
    if (!items.length) throw new HttpError(400, 'The cart is empty');

    // Merge duplicate lines and validate quantities
    const wanted = new Map();
    for (const item of items) {
        if (!mongoose.isValidObjectId(item.productId)) throw new HttpError(400, 'Invalid product in cart');
        const quantity = toNumber(item.quantity, { min: 1, integer: true });
        if (Number.isNaN(quantity)) throw new HttpError(400, 'Quantities must be whole numbers of at least 1');
        const key = String(item.productId);
        wanted.set(key, (wanted.get(key) || 0) + quantity);
    }

    const products = await Product.find(scopeFilter(res, { _id: { $in: [...wanted.keys()] } }));
    if (products.length !== wanted.size) throw new HttpError(400, 'Some products in the cart are not available in this department');

    // Take the stock, rolling back what was taken if any item runs out
    const taken = [];
    for (const product of products) {
        const quantity = wanted.get(String(product._id));
        const updated = await Product.findOneAndUpdate(
            { _id: product._id, quantity: { $gte: quantity } },
            { $inc: { quantity: -quantity } }
        );
        if (!updated) {
            await Promise.all(taken.map(({ id, quantity: q }) => Product.updateOne({ _id: id }, { $inc: { quantity: q } })));
            throw new HttpError(409, `Not enough stock for "${product.productName}" (only ${product.quantity} left)`);
        }
        taken.push({ id: product._id, quantity });
    }

    try {
        const lines = products.map((product) => {
            const quantity = wanted.get(String(product._id));
            const unitPrice = product.sellingPrice || 0;
            return { product, quantity, unitPrice, subTotal: money(unitPrice * quantity) };
        });
        const grandTotal = money(lines.reduce((sum, l) => sum + l.subTotal, 0));
        const amountPaid = toNumber(req.body.amountPaid, { min: 0 });

        let customerId;
        if (req.body.customerId && mongoose.isValidObjectId(req.body.customerId)) {
            const customer = await Customer.findOne({ _id: req.body.customerId, organizationId: user.organizationId });
            if (customer) customerId = customer._id;
        }

        const referenceId = `ORD${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
        const order = await Order.create({
            referenceId,
            salesPersonId: user._id,
            customerId,
            grandTotal,
            amountPaid: Number.isNaN(amountPaid) ? 0 : money(amountPaid),
            organizationId: user.organizationId,
            departmentId
        });

        const salesDocs = await Sales.insertMany(lines.map((l, i) => ({
            referenceId: `${referenceId}-${i + 1}`,
            orderId: order._id,
            productId: l.product._id,
            productName: l.product.productName,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            subTotal: l.subTotal,
            organizationId: user.organizationId,
            departmentId
        })));
        order.sales = salesDocs.map((s) => s._id);
        await order.save();

        res.status(201).json({ message: 'Sale recorded successfully', data: order, error: false });
    } catch (err) {
        // Give the stock back if the order could not be written
        await Promise.all(taken.map(({ id, quantity }) => Product.updateOne({ _id: id }, { $inc: { quantity } })));
        throw err;
    }
});

const populateOrder = (query) => query
    .populate({ path: 'sales', populate: { path: 'productId' } })
    .populate('salesPersonId', 'username')
    .populate('departmentId', 'name address phone');

const getSales = asyncHandler(async (req, res) => {
    const startDate = new Date(req.query.startDate);
    const endDate = new Date(req.query.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        throw new HttpError(400, 'Please choose a valid date range');
    }
    // Make the end date inclusive (whole day)
    endDate.setDate(endDate.getDate() + 1);

    const orders = await populateOrder(Order.find(scopeFilter(res, {
        createdAt: { $gte: startDate, $lt: endDate }
    }))).sort({ createdAt: -1 });

    res.json({ data: orders, error: false });
});

/** One order by its reference, for printing/reprinting the receipt. */
const getOrder = asyncHandler(async (req, res) => {
    const order = await populateOrder(Order.findOne(scopeFilter(res, { referenceId: req.params.reference })));
    if (!order) throw new HttpError(404, 'Receipt not found');
    res.json({ data: order, error: false });
});

module.exports = { addSales, getSales, getOrder };
