const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'default_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Génère un token JWT pour un utilisateur donné.
 * @param {Object} user - L'utilisateur à signer dans le token
 * @returns {String} Le token JWT signé
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      establishment_name: user.establishment_name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Vérifie et décode un token JWT.
 * @param {String} token - Le token JWT à vérifier
 * @returns {Object|null} Le payload décodé ou null si invalide
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

module.exports = {
  generateToken,
  verifyToken,
  JWT_SECRET,
  JWT_EXPIRES_IN,
};