const express = require('express');
const router = express.Router();
const { requireFeature } = require('../middlewares/access');

const canRead = requireFeature('suppliers', 'inventory');
const canWrite = requireFeature('suppliers');
const supplierController = require('../controllers/supplierController');

router.get('', canRead, supplierController.getSuppliers);
router.post('', canWrite, supplierController.addSupplier);
router.patch('', canWrite, supplierController.updateSupplier);
router.delete('', canWrite, supplierController.deleteSupplier);

module.exports = router;