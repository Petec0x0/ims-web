const express = require('express');
const router = express.Router();
const { requireFeature } = require('../middlewares/access');

const canRead = requireFeature('categories', 'inventory');
const canWrite = requireFeature('categories');
const categoryController = require('../controllers/categoryController');

router.get('', canRead, categoryController.getCategories);
router.post('', canWrite, categoryController.addCategory);
router.patch('', canWrite, categoryController.updateCategory);
router.delete('', canWrite, categoryController.deleteCategory);

module.exports = router;