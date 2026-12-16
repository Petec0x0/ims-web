const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Product, Brand, Category, Supplier } = require('../models');
const { scopeFilter } = require('../middlewares/access');
const { asyncHandler, HttpError, escapeRegex, toNumber } = require('../utils/helpers');

const PLACEHOLDER = 'uploads/thumbnails/product-placeholder.svg';

const removeUploadedFile = (req) => {
    if (req.file) fs.unlink(req.file.path, () => {});
};

/** Make sure a referenced brand/category/supplier belongs to the same organization. */
const ownRef = async (Model, id, orgId) => {
    if (!id) return undefined;
    if (!mongoose.isValidObjectId(id)) return undefined;
    const doc = await Model.findOne({ _id: id, organizationId: orgId }).select('_id');
    return doc ? doc._id : undefined;
};

const addProduct = asyncHandler(async (req, res) => {
    const user = res.locals.user;
    try {
        // Admins looking at "All departments" must say which store the stock is for
        const departmentId = res.locals.departmentId;
        if (!departmentId) throw new HttpError(400, 'Select a department (top bar) before adding products');

        const productName = String(req.body.productName || '').trim();
        const purchasedPrice = toNumber(req.body.purchasedPrice, { min: 0 });
        const sellingPrice = toNumber(req.body.sellingPrice, { min: 0 });
        const quantity = toNumber(req.body.quantity, { min: 0 });
        if (!productName) throw new HttpError(400, 'Product name is required');
        if (Number.isNaN(purchasedPrice) || Number.isNaN(sellingPrice)) throw new HttpError(400, 'Prices must be valid positive numbers');
        if (Number.isNaN(quantity)) throw new HttpError(400, 'Quantity must be a valid positive number');

        /**
         * The referenceId is serving as Barcode storage.
         * If it does not exist, create one from time stamp
         */
        const referenceId = String(req.body.referenceId || '').trim() || `PRO${Date.now()}`;
        if (await Product.exists({ organizationId: user.organizationId, departmentId, referenceId })) {
            throw new HttpError(409, 'A product with this barcode already exists in this department');
        }

        const product = await Product.create({
            referenceId,
            productName,
            description: req.body.description,
            brandId: await ownRef(Brand, req.body.brandId, user.organizationId),
            categoryId: await ownRef(Category, req.body.categoryId, user.organizationId),
            supplierId: await ownRef(Supplier, req.body.supplierId, user.organizationId),
            purchasedPrice,
            sellingPrice,
            quantity,
            unitOfMeasurement: req.body.unitOfMeasurement,
            status: req.body.status,
            organizationId: user.organizationId,
            departmentId,
            // Store a URL-style path (forward slashes) regardless of OS
            thumbnailPath: req.file ? `uploads/thumbnails/${req.file.filename}` : PLACEHOLDER
        });

        res.status(201).json({ message: 'Product added successfully', data: product, error: false });
    } catch (err) {
        removeUploadedFile(req);
        throw err;
    }
});

const getProducts = asyncHandler(async (req, res) => {
    const filter = scopeFilter(res);
    if (req.query.query) {
        const q = escapeRegex(req.query.query);
        filter.$or = [
            { productName: { $regex: q, $options: 'i' } },
            { referenceId: { $regex: q, $options: 'i' } }
        ];
    }
    const products = await Product.find(filter)
        .populate('brandId')
        .populate('categoryId')
        .populate('departmentId', 'name')
        .sort({ productName: 1 });
    res.json({ data: products, error: false });
});

/** Find one product in the current department by barcode/reference. */
const getOneProductByReference = asyncHandler(async (req, res) => {
    const referenceId = String(req.query.referenceId || '').trim();
    if (!referenceId) return res.json({ data: null, error: false });
    const product = await Product.findOne(scopeFilter(res, { referenceId }));
    res.json({ data: product, error: false });
});

/** Products in stock matching the search (used by the POS). */
const searchProduct = asyncHandler(async (req, res) => {
    const q = escapeRegex(req.query.query || '');
    const products = await Product.find(scopeFilter(res, {
        $or: [
            { productName: { $regex: q, $options: 'i' } },
            { referenceId: { $regex: q, $options: 'i' } }
        ],
        quantity: { $gt: 0 }
    }))
        .sort({ productName: 1 })
        .limit(20);
    res.json({ data: products, error: false });
});

const updateProduct = asyncHandler(async (req, res) => {
    const productId = req.body.productId;
    if (!mongoose.isValidObjectId(productId)) throw new HttpError(400, 'Invalid product');
    const product = await Product.findOne(scopeFilter(res, { _id: productId }));
    if (!product) throw new HttpError(404, 'Product not found');

    if (req.body.productName !== undefined) {
        const name = String(req.body.productName).trim();
        if (!name) throw new HttpError(400, 'Product name is required');
        product.productName = name;
    }
    for (const field of ['purchasedPrice', 'sellingPrice', 'quantity']) {
        if (req.body[field] !== undefined) {
            const value = toNumber(req.body[field], { min: 0 });
            if (Number.isNaN(value)) throw new HttpError(400, `${field} must be a valid positive number`);
            product[field] = value;
        }
    }
    await product.save();
    res.json({ data: product, error: false });
});

const deleteProduct = asyncHandler(async (req, res) => {
    const productId = req.body.productId;
    if (!mongoose.isValidObjectId(productId)) throw new HttpError(400, 'Invalid product');
    const product = await Product.findOneAndDelete(scopeFilter(res, { _id: productId }));
    if (!product) throw new HttpError(404, 'Product not found');
    // Remove the uploaded image (never the shared placeholder)
    if (product.thumbnailPath && product.thumbnailPath !== PLACEHOLDER) {
        const file = path.join(__dirname, '..', product.thumbnailPath);
        if (file.startsWith(path.join(__dirname, '..', 'uploads'))) fs.unlink(file, () => {});
    }
    res.json({ data: product, error: false });
});

module.exports = {
    addProduct,
    getProducts,
    searchProduct,
    updateProduct,
    deleteProduct,
    getOneProductByReference
};
