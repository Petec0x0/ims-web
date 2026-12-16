const { Customer } = require('../models');
const makeCrud = require('./crudFactory');

const crud = makeCrud(Customer, {
    label: 'customer',
    idField: 'customerId',
    nameField: 'customerName',
    createFields: ['customerName', 'customerContact', 'customerAddress'],
    updateFields: ['customerContact', 'customerAddress']
});

module.exports = {
    addCustomer: crud.add,
    getCustomers: crud.list,
    updateCustomer: crud.update,
    deleteCustomer: crud.remove
};
