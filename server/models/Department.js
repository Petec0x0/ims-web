const mongoose = require('mongoose');

/**
 * A department is one store/branch of an organization.
 * Products (stock) and sales belong to a department, while
 * brands, categories, suppliers and customers are shared by
 * the whole organization.
 */
const departmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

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

        active: {
            type: Boolean,
            default: true
        },

        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true,
            index: true
        }
    },
    {
        timestamps: true
    }
);

departmentSchema.index({ organizationId: 1, name: 1 }, { unique: true });

const Department = mongoose.model('Department', departmentSchema);
module.exports = Department;
