const mysql = require('mysql2/promise');

async function configure() {
  const c = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    allowPublicKeyRetrieval: true
  });

  await c.query("UPDATE mysql.user SET plugin='mysql_native_password', authentication_string='' WHERE User='root' AND Host='localhost'");
  await c.query('FLUSH PRIVILEGES');
  console.log('Root configuré: plugin=mysql_native_password, mot de passe vide');

  await c.end();
}

configure().catch(e => console.error(e.message));