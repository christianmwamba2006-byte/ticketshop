const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'default_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * POST /api/auth/register
 * Inscrit un nouvel utilisateur dans MySQL.
 */
exports.register = async (req, res) => {
  const { username, password, establishment_name, charge_price, lost_token_price, theme_color } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'username et password sont requis' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Cet utilisateur existe déjà' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO users (username, password_hash, establishment_name, charge_price, lost_token_price, theme_color, last_ticket_number)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [username, passwordHash, establishment_name || '', charge_price || '1000 FC', lost_token_price || '5 $', theme_color || '#0d6efd']
    );

    const newUserId = result.insertId;

    const token = jwt.sign(
      { id: newUserId, username, establishment_name: establishment_name || '' },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      message: 'Utilisateur créé avec succès',
      user: {
        id: newUserId,
        username,
        establishment_name: establishment_name || '',
        charge_price: charge_price || '1000 FC',
        lost_token_price: lost_token_price || '5 $',
        theme_color: theme_color || '#0d6efd',
        last_ticket_number: 0
      },
      token
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};

/**
 * POST /api/auth/login
 * Connecte un utilisateur et retourne un token JWT.
 */
exports.login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'username et password sont requis' });
  }

  try {
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, establishment_name: user.establishment_name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.json({
      message: 'Connexion réussie',
      user: {
        id: user.id,
        username: user.username,
        establishment_name: user.establishment_name,
        charge_price: user.charge_price,
        lost_token_price: user.lost_token_price,
        theme_color: user.theme_color,
        last_ticket_number: user.last_ticket_number
      },
      token
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};

/**
 * PUT /api/auth/account/username
 * Modifie le nom d'utilisateur du compte authentifié.
 */
exports.updateUsername = async (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  if (!username || username.length > 60) {
    return res.status(400).json({ message: 'Le nom d’utilisateur doit contenir entre 1 et 60 caractères.' });
  }

  try {
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE username = ? AND id <> ?',
      [username, req.user.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Ce nom d’utilisateur est déjà utilisé.' });
    }

    await pool.query('UPDATE users SET username = ? WHERE id = ?', [username, req.user.id]);
    const [users] = await pool.query(
      'SELECT id, username, establishment_name FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

    const user = users[0];
    const token = jwt.sign(
      { id: user.id, username: user.username, establishment_name: user.establishment_name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    return res.json({ message: 'Nom d’utilisateur modifié.', user: { id: user.id, username: user.username }, token });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ce nom d’utilisateur est déjà utilisé.' });
    }
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

/**
 * PUT /api/auth/account/password
 * Modifie le mot de passe après vérification du mot de passe actuel.
 */
exports.updatePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  if (typeof current_password !== 'string' || !current_password || typeof new_password !== 'string') {
    return res.status(400).json({ message: 'Le mot de passe actuel et le nouveau mot de passe sont requis.' });
  }
  if (new_password.length < 8 || Buffer.byteLength(new_password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères et au maximum 72 octets.' });
  }
  if (current_password === new_password) {
    return res.status(400).json({ message: 'Le nouveau mot de passe doit être différent du mot de passe actuel.' });
  }

  try {
    const [users] = await pool.query(
      'SELECT id, username, establishment_name, password_hash FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé.' });

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(current_password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Le mot de passe actuel est incorrect.' });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id]);
    const token = jwt.sign(
      { id: user.id, username: user.username, establishment_name: user.establishment_name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    return res.json({ message: 'Mot de passe modifié.', token });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

/**
 * GET /api/auth/me
 * Retourne les infos de l'utilisateur connecté.
 */
exports.me = async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, establishment_name, charge_price, lost_token_price, theme_color, last_ticket_number FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    return res.json({ user: users[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};
