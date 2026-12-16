const express = require('express');
const router = express.Router();
const { requireFeature } = require('../middlewares/access');

const canRead = requireFeature('customers', 'pos');
const canWrite = requireFeature('customers');
const customerController = require('../controllers/customerController');

router.get('', canRead, customerController.getCustomers);
router.post('', canWrite, customerController.addCustomer);
router.patch('', canWrite, customerController.updateCustomer);
router.delete('', canWrite, customerController.deleteCustomer);

module.exports = router;