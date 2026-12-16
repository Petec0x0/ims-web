const express = require('express');
const router = express.Router();
const { requireFeature } = require('../middlewares/access');

const canRead = requireFeature('brands', 'inventory');
const canWrite = requireFeature('brands');
const brandController = require('../controllers/brandController');

router.get('', canRead, brandController.getBrands);
router.post('', canWrite, brandController.addBrand);
router.patch('', canWrite, brandController.updateBrand);
router.delete('', canWrite, brandController.deleteBrand);

module.exports = router;