const { Brand } = require('../models');
const makeCrud = require('./crudFactory');

const crud = makeCrud(Brand, {
    label: 'brand',
    idField: 'brandId',
    nameField: 'brandName',
    createFields: ['brandName', 'status'],
    updateFields: ['status']
});

module.exports = {
    addBrand: crud.add,
    getBrands: crud.list,
    updateBrand: crud.update,
    deleteBrand: crud.remove
};
