require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function init() {
  // Connexion sur port 3307 (MySQL/MariaDB démarré avec --skip-grant-tables)
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3307,
    user: 'root',
    password: '',
    allowPublicKeyRetrieval: true
  });
  console.log('✅ Connecté à MySQL (skip-grant-tables sur port 3307)');

  try {
    // 1. Créer la base de données
    await connection.query('CREATE DATABASE IF NOT EXISTS ticket_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    console.log('✅ Base de données ticket_shop créée ou déjà existante');

    await connection.query('USE ticket_shop');

    // 2. Lire et exécuter le schéma
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    const statements = schema.split(';').map(s => s.trim()).filter(s => s.length > 0);

    for (const stmt of statements) {
      if (stmt.startsWith('USE ')) continue;
      await connection.query(stmt);
    }
    console.log('✅ Schéma SQL exécuté avec succès');

    // 3. Vérifier les tables
    const [tables] = await connection.query('SHOW TABLES');
    console.log('\n📋 Tables dans ticket_shop :');
    tables.forEach(t => console.log('   -', Object.values(t)[0]));

    const [usersCols] = await connection.query('DESCRIBE users');
    console.log('\n📋 Structure users :');
    usersCols.forEach(c => console.log(`   ${c.Field} | ${c.Type} | ${c.Null} | ${c.Key} | ${c.Default}`));

    const [batchesCols] = await connection.query('DESCRIBE generation_batches');
    console.log('\n📋 Structure generation_batches :');
    batchesCols.forEach(c => console.log(`   ${c.Field} | ${c.Type} | ${c.Null} | ${c.Key} | ${c.Default}`));

    console.log('\n✅ Initialisation MySQL terminée avec succès !');
    await connection.end();
  } catch (error) {
    console.error('❌ Erreur lors de l initialisation :', error.message);
    process.exit(1);
  }
}

init();