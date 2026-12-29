require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const authMiddleware = require('./middleware/authMiddleware');
const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);

// Routes tickets protégées par JWT
app.use('/api/tickets', authMiddleware, ticketRoutes);

app.get('/api/health', (req, res) => {
  res.json({ message: 'TicketShop API disponible' });
});

// Le frontend et l'API partagent la même origine en développement et en déploiement.
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, HOST, () => {
  console.log(`Serveur démarré sur le port ${PORT} (écoute ${HOST})`);
});

module.exports = app;
