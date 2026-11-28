const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
host: process.env.MYSQLHOST,
port: process.env.MYSQLPORT,
user: process.env.MYSQLUSER,
password: process.env.MYSQLPASSWORD,
database: process.env.MYSQL_DATABASE,
waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});
pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => console.log('Tabela users pronta'))
  .catch(err => console.log('Erro ao criar tabela:', err.message));

module.exports = pool;
module.exports = pool;