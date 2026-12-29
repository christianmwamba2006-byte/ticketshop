const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// POST /api/auth/register - Inscription
router.post('/register', authController.register);

// POST /api/auth/login - Connexion
router.post('/login', authController.login);

// GET /api/auth/me - Route protégée (test du token)
router.get('/me', authMiddleware, authController.me);

// Modifications du compte protégées par JWT
router.put('/account/username', authMiddleware, authController.updateUsername);
router.put('/account/password', authMiddleware, authController.updatePassword);

module.exports = router;
