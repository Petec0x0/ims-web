const mongoose = require('mongoose');

const salesSchema = new mongoose.Schema(
    {   
        referenceId: {
            type: String,
            required: true
        },

        orderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Order'
        },

        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },

        quantity: {
            type: Number,
            required: true
        },

        // Price at the moment of the sale, so later price changes
        // do not rewrite history
        unitPrice: {
            type: Number
        },

        productName: {
            type: String
        },

        subTotal: {
            type: Number
        },

        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department'
        },

        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization'
        }
    },
    {
        timestamps: false
    }
);

const Sales = mongoose.model('Sales', salesSchema);
module.exports = Sales;