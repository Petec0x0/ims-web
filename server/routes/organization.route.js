const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');

// Mounted behind verifyUser + requireAdmin in server.js
router.patch('', departmentController.updateOrganization);

module.exports = router;
