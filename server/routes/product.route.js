const express = require('express');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireFeature } = require('../middlewares/access');

const ALLOWED_IMAGES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads', 'thumbnails')),
    filename: (req, file, cb) => {
        cb(null, `thumbnail-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED_IMAGES[file.mimetype]}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_IMAGES[file.mimetype]) return cb(null, true);
        const err = new Error('Only JPG, PNG, WEBP or GIF images are allowed');
        err.status = 400;
        cb(err);
    }
});

const inventory = requireFeature('inventory');
const lookup = requireFeature('inventory', 'pos');

router.get('', inventory, productController.getProducts);
router.get('/search', lookup, productController.searchProduct);
router.get('/find', lookup, productController.getOneProductByReference);
router.post('', inventory, upload.single('thumbnail'), productController.addProduct);
router.patch('', inventory, productController.updateProduct);
router.delete('', inventory, productController.deleteProduct);

module.exports = router;
