require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function init() {
  let connection;
  try {
    // Connexion sans spécifier de base de données d'abord
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    // Créer la base de données si elle n'existe pas
    await connection.query('CREATE DATABASE IF NOT EXISTS ticket_shop');
    console.log('Base de données ticket_shop créée ou déjà existante');

    await connection.query('USE ticket_shop');

    // Lire et exécuter le schéma
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Diviser par ";" et exécuter chaque statement
    const statements = schema.split(';').filter(s => s.trim());

    for (const stmt of statements) {
      const trimmed = stmt.trim();
      if (trimmed.startsWith('USE ')) {
        await connection.query(trimmed);
        console.log('✓', trimmed);
      } else if (trimmed.length > 0) {
        await connection.query(trimmed);
        console.log('✓ Statement exécuté');
      }
    }

    // Vérifier les tables
    const [tables] = await connection.query('SHOW TABLES');
    console.log('\nTables dans ticket_shop :');
    tables.forEach(t => console.log('  -', Object.values(t)[0]));

    console.log('\n✅ Initialisation de la base de données terminée avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors de l initialisation :', error.message);
    process.exit(1);
  } finally {
    if (connection) connection.end();
  }
}

init();