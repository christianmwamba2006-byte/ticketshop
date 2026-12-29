const mysql = require('mysql2/promise');

async function test() {
  try {
    const c = await mysql.createConnection({ host: '127.0.0.1', port: 3307, user: 'root', password: '' });
    console.log('Connected on 3307');
    const [dbs] = await c.query('SHOW DATABASES');
    console.log('Databases:', dbs.map(d => Object.values(d)[0]).join(', '));
    
    // Fix root user to allow passwordless connections
    await c.query("ALTER USER 'root'@'localhost' IDENTIFIED BY ''");
    await c.query("FLUSH PRIVILEGES");
    console.log('Root user updated to allow empty password');
    
    await c.end();
  } catch (e) {
    console.error('Error:', e.message);
  }
}

test();