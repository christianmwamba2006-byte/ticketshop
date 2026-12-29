const mysql = require('mysql2/promise');

async function test() {
  const configs = [
    { host: '127.0.0.1', port: 3306, user: 'root', password: '', allowPublicKeyRetrieval: true },
    { host: '127.0.0.1', port: 3306, user: 'root', password: 'root', allowPublicKeyRetrieval: true },
    { host: '127.0.0.1', port: 3306, user: 'root', password: 'password', allowPublicKeyRetrieval: true },
    { host: 'localhost', port: 3306, user: 'root', password: '', allowPublicKeyRetrieval: true },
    { host: 'localhost', port: 3306, user: 'root', password: 'root', allowPublicKeyRetrieval: true },
  ];

  for (const config of configs) {
    try {
      const c = await mysql.createConnection(config);
      console.log('✅ Connecté:', JSON.stringify(config));
      const [dbs] = await c.query('SHOW DATABASES');
      console.log('Bases:', dbs.map(d => Object.values(d)[0]).join(', '));
      await c.end();
      return;
    } catch (e) {
      console.log('❌ Échec:', config.host + ':' + config.port + ' - ' + e.message);
    }
  }
}

test();