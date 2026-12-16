const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyUser = require('../middlewares/verifyUser');
const { loginLimiter } = require('../middlewares/loginLimiter');

router.post('/onboard', authController.onboard);
router.post('/login', loginLimiter, authController.login);
router.post('/logout', authController.logout);
router.get('/me', verifyUser, authController.me);
router.post('/change-password', verifyUser, authController.changePassword);

module.exports = router;
