const { Order, Product } = require('../models');
const { scopeFilter } = require('../middlewares/access');
const { asyncHandler } = require('../utils/helpers');

const LOW_STOCK_LIMIT = 5;

const getStats = asyncHandler(async (req, res) => {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [totalProduct, lowStockProduct, outOfStockProduct, monthSales] = await Promise.all([
        Product.countDocuments(scopeFilter(res)),
        // Low stock = still available but running out (out of stock is counted separately)
        Product.countDocuments(scopeFilter(res, { quantity: { $gt: 0, $lt: LOW_STOCK_LIMIT } })),
        Product.countDocuments(scopeFilter(res, { quantity: { $lt: 1 } })),
        Order.aggregate([
            { $match: scopeFilter(res, { createdAt: { $gte: monthStart } }) },
            { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } }
        ])
    ]);

    res.json({
        data: {
            totalProduct,
            lowStockProduct,
            outOfStockProduct,
            saleThisMonth: monthSales.length ? monthSales[0].total : 0,
            ordersThisMonth: monthSales.length ? monthSales[0].count : 0
        },
        error: false
    });
});

module.exports = { getStats };
