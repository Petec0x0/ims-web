const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');

// Mounted behind verifyUser + requireAdmin in server.js
router.get('', departmentController.getDepartments);
router.post('', departmentController.addDepartment);
router.patch('/:id', departmentController.updateDepartment);
router.delete('/:id', departmentController.deleteDepartment);

module.exports = router;
