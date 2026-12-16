const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        referenceId: {
            type: String,
            required: true
        },

        productName: {
            type: String,
            required: true
        },

        description: {
            type: String
        },

        brandId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Brand'
        },

        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category'
        },

        subCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubCategory'
        },

        purchasedPrice: {
            type: Number
        },

        sellingPrice: {
            type: Number
        },

        quantity: {
            type: Number
        },

        unitOfMeasurement: {
            type: String
        },
        
        thumbnailPath: {
            type: String
        },

        status: {
            type: String
        },

        supplierId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Supplier'
        },

        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization'
        },

        // The store this stock belongs to
        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department'
        }
    },
    {
        timestamps: true
    }
);

// A barcode only has to be unique inside one store: the same item
// can be stocked by several departments of the same organization.
productSchema.index({ organizationId: 1, departmentId: 1, referenceId: 1 }, { unique: true });

const Product = mongoose.model('Product', productSchema);
module.exports = Product;