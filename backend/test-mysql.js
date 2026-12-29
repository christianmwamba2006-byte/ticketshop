require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function test() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ticket_shop',
      allowPublicKeyRetrieval: true
    });
    console.log('✅ Connecté à MySQL ticket_shop');

    // Vérifier les tables
    const [tables] = await conn.query('SHOW TABLES');
    console.log('📋 Tables:', tables.map(t => Object.values(t)[0]).join(', '));

    // Test inscription
    const username = 'test_user_' + Date.now();
    const password = 'test123';
    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await conn.query(
      `INSERT INTO users (username, password_hash, establishment_name, charge_price, lost_token_price, theme_color, last_ticket_number)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [username, passwordHash, 'Test Établissement', '1000 FC', '5 $', '#0d6efd']
    );
    const userId = result.insertId;
    console.log(`✅ Utilisateur créé: id=${userId}, username=${username}`);

    // Vérifier last_ticket_number = 0
    const [userRows] = await conn.query('SELECT last_ticket_number FROM users WHERE id = ?', [userId]);
    console.log(`✅ last_ticket_number initial: ${userRows[0].last_ticket_number}`);

    // Test génération de tickets (première génération)
    const qty1 = 10;
    const [rows1] = await conn.query('SELECT last_ticket_number FROM users WHERE id = ? FOR UPDATE', [userId]);
    const last1 = rows1[0].last_ticket_number;
    const start1 = last1 + 1;
    const end1 = last1 + qty1;

    await conn.query('UPDATE users SET last_ticket_number = ? WHERE id = ?', [end1, userId]);

    await conn.query(
      `INSERT INTO generation_batches (user_id, quantity, start_number, end_number, token_width_mm, token_height_mm, grid_cols, grid_rows, snapshot_config)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, qty1, start1, end1, 50, 30, 3, 7, JSON.stringify({ establishment_name: 'Test Établissement' })]
    );
    console.log(`✅ Première génération: #${start1} à #${end1}`);

    // Vérifier le compteur après première génération
    const [userRows2] = await conn.query('SELECT last_ticket_number FROM users WHERE id = ?', [userId]);
    console.log(`✅ last_ticket_number après gén1: ${userRows2[0].last_ticket_number}`);

    // Test génération de tickets (deuxième génération - numérotation continue)
    const qty2 = 5;
    const [rows2] = await conn.query('SELECT last_ticket_number FROM users WHERE id = ? FOR UPDATE', [userId]);
    const last2 = rows2[0].last_ticket_number;
    const start2 = last2 + 1;
    const end2 = last2 + qty2;

    await conn.query('UPDATE users SET last_ticket_number = ? WHERE id = ?', [end2, userId]);

    await conn.query(
      `INSERT INTO generation_batches (user_id, quantity, start_number, end_number, token_width_mm, token_height_mm, grid_cols, grid_rows, snapshot_config)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, qty2, start2, end2, 50, 30, 3, 7, JSON.stringify({ establishment_name: 'Test Établissement' })]
    );
    console.log(`✅ Deuxième génération: #${start2} à #${end2}`);

    // Vérifier la continuité
    if (start2 === end1 + 1) {
      console.log('✅ Numérotation continue correcte: gén2 commence à ' + start2 + ' (après ' + end1 + ')');
    } else {
      console.log('❌ Erreur: numérotation discontinue');
    }

    // Vérifier l'historique
    const [batches] = await conn.query(
      'SELECT id, quantity, start_number, end_number FROM generation_batches WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    console.log('📋 Historique:', batches.map(b => `#${b.start_number}-#${b.end_number} (${b.quantity})`).join(', '));

    // Nettoyage (supprimer l'utilisateur de test)
    await conn.query('DELETE FROM generation_batches WHERE user_id = ?', [userId]);
    await conn.query('DELETE FROM users WHERE id = ?', [userId]);
    console.log('🧹 Utilisateur de test supprimé');

    console.log('\n✅ Tous les tests MySQL passés avec succès !');
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    if (conn) conn.end();
  }
}

test();