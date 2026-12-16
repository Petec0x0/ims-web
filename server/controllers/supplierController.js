const { Supplier } = require('../models');
const makeCrud = require('./crudFactory');

const crud = makeCrud(Supplier, {
    label: 'supplier',
    idField: 'supplierId',
    nameField: 'supplierName',
    createFields: ['supplierName', 'supplierContact', 'status'],
    updateFields: ['status', 'supplierContact']
});

module.exports = {
    addSupplier: crud.add,
    getSuppliers: crud.list,
    updateSupplier: crud.update,
    deleteSupplier: crud.remove
};
