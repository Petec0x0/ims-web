const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { requireFeature } = require('../middlewares/access');

router.get('', requireFeature('overview'), statsController.getStats);

module.exports = router;
