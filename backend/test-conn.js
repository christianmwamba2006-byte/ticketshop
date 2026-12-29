const mysql = require('mysql2/promise');

async function test() {
  try {
    const c = await mysql.createConnection({
      host: '127.0.0.1',
      port: 3307,
      user: 'root',
      password: '',
      allowPublicKeyRetrieval: true
    });
    console.log('✅ Connecté sur 3307 (skip-grant-tables)');
    const [dbs] = await c.query('SHOW DATABASES');
    console.log('Bases:', dbs.map(d => Object.values(d)[0]).join(', '));
    const [tables] = await c.query('SHOW TABLES FROM ticket_shop');
    console.log('Tables ticket_shop:', tables.map(t => Object.values(t)[0]).join(', '));
    await c.end();
  } catch (e) {
    console.error('ERR:', e.message);
  }
}

test();