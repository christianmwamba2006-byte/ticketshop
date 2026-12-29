const mysql = require('mysql2/promise');

async function test() {
  // Try named pipe connection (Windows MySQL)
  try {
    const conn = await mysql.createConnection({
      host: '.',
      user: 'root',
      password: '',
      namedPipe: true,
      socket: '\\\\.\\pipe\\MySQL'
    });
    console.log('✅ Connexion via named pipe réussie !');
    const [dbs] = await conn.query('SHOW DATABASES');
    console.log('Bases:', dbs.map(d => Object.values(d)[0]).join(', '));
    await conn.end();
    return;
  } catch (err) {
    console.log('❌ Named pipe échoué:', err.message);
  }

  // Try localhost with socket
  try {
    const conn = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: '',
      socket: 'C:/xampp/mysql/mysql.sock'
    });
    console.log('✅ Connexion via socket réussie !');
    const [dbs] = await conn.query('SHOW DATABASES');
    console.log('Bases:', dbs.map(d => Object.values(d)[0]).join(', '));
    await conn.end();
    return;
  } catch (err) {
    console.log('❌ Socket échoué:', err.message);
  }

  console.log('\nAucune configuration n a fonctionné.');
}

test();