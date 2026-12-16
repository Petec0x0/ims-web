const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
    {
        referenceId: {
            type: String,
            required: true
        },

        orderDate: {
            type: Date,
            default: Date.now
        },

        salesPersonId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Customer'
        },

        grandTotal: {
            type: Number
        },

        amountPaid: {
            type: Number,
            default: 0
        },

        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            index: true
        },

        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            index: true
        },

        sales: [{
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'Sales'
        }]
    },
    {
        timestamps: true
    }
);

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;