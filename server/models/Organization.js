const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
    {
        organizationName: {
            type: String,
            trim: true
        },

        creatorEmail: {
            type: String
        },

        // Printed on receipts when the department has no address/phone of its own
        address: {
            type: String,
            trim: true,
            default: ''
        },

        phone: {
            type: String,
            trim: true,
            default: ''
        },

        receiptFooter: {
            type: String,
            trim: true,
            default: 'Thank you for your patronage!'
        },

        currencySymbol: {
            type: String,
            trim: true,
            default: '₦'
        }
    },
    {
        timestamps: true
    }
);

const Organization = mongoose.model('Organization', organizationSchema);
module.exports = Organization;
