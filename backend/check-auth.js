const mysql = require('mysql2/promise');

async function check() {
  const c = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3307,
    user: 'root',
    password: '',
    allowPublicKeyRetrieval: true
  });

  const [users] = await c.query("SELECT user, host, plugin, authentication_string FROM mysql.user WHERE user = 'root'");
  console.log('Utilisateurs root:', users);

  await c.end();
}

check().catch(e => console.error(e.message));