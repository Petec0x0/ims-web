const { Category } = require('../models');
const makeCrud = require('./crudFactory');

const crud = makeCrud(Category, {
    label: 'category',
    idField: 'categoryId',
    nameField: 'categoryName',
    createFields: ['categoryName', 'status'],
    updateFields: ['status']
});

module.exports = {
    addCategory: crud.add,
    getCategories: crud.list,
    updateCategory: crud.update,
    deleteCategory: crud.remove
};
