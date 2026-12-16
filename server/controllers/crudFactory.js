const mongoose = require('mongoose');
const { asyncHandler, HttpError } = require('../utils/helpers');

/**
 * Builds add/get/update/delete controllers for the simple organization-wide
 * lists (brands, categories, customers, suppliers). They keep the request and
 * response shapes the client already uses.
 */
const makeCrud = (Model, { label, idField, nameField, createFields, updateFields }) => {
    const pick = (body, fields) => {
        const out = {};
        for (const f of fields) {
            if (body[f] !== undefined) out[f] = typeof body[f] === 'string' ? body[f].trim() : body[f];
        }
        return out;
    };

    const findOwn = async (res, id) => {
        if (!mongoose.isValidObjectId(id)) throw new HttpError(400, `Invalid ${label}`);
        const doc = await Model.findOne({ _id: id, organizationId: res.locals.user.organizationId });
        if (!doc) throw new HttpError(404, `${label[0].toUpperCase()}${label.slice(1)} not found`);
        return doc;
    };

    const add = asyncHandler(async (req, res) => {
        const data = pick(req.body, createFields);
        if (!data[nameField]) throw new HttpError(400, 'Name is required');
        const doc = await Model.create({ ...data, organizationId: res.locals.user.organizationId });
        res.status(201).json({ message: `${label[0].toUpperCase()}${label.slice(1)} created successfully`, data: doc, error: false });
    });

    const list = asyncHandler(async (req, res) => {
        const docs = await Model.find({ organizationId: res.locals.user.organizationId }).sort({ [nameField]: 1 });
        res.json({ data: docs, error: false });
    });

    const update = asyncHandler(async (req, res) => {
        const doc = await findOwn(res, req.body[idField]);
        Object.assign(doc, pick(req.body, updateFields));
        await doc.save();
        res.json({ data: doc, error: false });
    });

    const remove = asyncHandler(async (req, res) => {
        const doc = await findOwn(res, req.body[idField]);
        await doc.deleteOne();
        res.json({ data: doc, error: false });
    });

    return { add, list, update, remove };
};

module.exports = makeCrud;
