const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Mounted behind verifyUser + requireAdmin in server.js
router.get('', userController.getUsers);
router.post('', userController.addUser);
router.patch('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;
