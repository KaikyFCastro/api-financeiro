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
pool.query(`DROP TABLE IF EXISTS transactions`).then(() => {
  return pool.query(`
    CREATE TABLE transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      type VARCHAR(20),
      description VARCHAR(255),
      amount DECIMAL(10,2),
      category VARCHAR(100),
      date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
}).then(() => console.log('Tabela transactions pronta'))
  .catch(err => console.log('Erro ao criar transactions:', err.message));

  module.exports = pool;
