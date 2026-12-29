const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');

// GET /api/tickets/config - Lire la configuration du jeton
router.get('/config', ticketController.getConfig);

// PUT /api/tickets/config - Modifier la configuration du jeton
router.put('/config', ticketController.updateConfig);

// POST /api/tickets/generate - Générer un lot de jetons (numérotation continue)
router.post('/generate', ticketController.generateTickets);

// GET /api/tickets/history - Historique des lots générés
router.get('/history', ticketController.getHistory);

module.exports = router;