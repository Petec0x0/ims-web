const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const { requireFeature } = require('../middlewares/access');

router.get('', requireFeature('sales'), salesController.getSales);
// Cashiers need to print the receipt of the sale they just made
router.get('/:reference', requireFeature('sales', 'pos'), salesController.getOrder);
router.post('', requireFeature('pos'), salesController.addSales);

module.exports = router;
