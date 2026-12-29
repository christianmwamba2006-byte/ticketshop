const mysql = require('mysql2/promise');

async function fix() {
  const c = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3307,
    user: 'root',
    password: '',
    allowPublicKeyRetrieval: true
  });
  await c.query("ALTER USER 'root'@'localhost' IDENTIFIED BY ''");
  await c.query('FLUSH PRIVILEGES');
  console.log('Root configuré avec mot de passe vide');
  await c.end();
}

fix().catch(e => console.error(e.message));