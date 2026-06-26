const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const dbType = 'mysql';
const database = process.env.MYSQL_DATABASE || 'enterprise_rag';

if (!/^[a-zA-Z0-9_]+$/.test(database)) {
  throw new Error('MYSQL_DATABASE may contain only letters, numbers, and underscores.');
}

const connectionConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'rag_app',
  password: process.env.MYSQL_PASSWORD || '',
  charset: 'utf8mb4',
  timezone: 'Z'
};

let pool;

async function initializeDatabase() {
  const bootstrap = await mysql.createConnection({ ...connectionConfig, multipleStatements: true });
  try {
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await bootstrap.end();
  }

  pool = mysql.createPool({
    ...connectionConfig,
    database,
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    multipleStatements: true
  });

  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);
  console.log(`MySQL database initialized: ${database}`);
}

function getPool() {
  if (!pool) throw new Error('Database has not been initialized.');
  return pool;
}

async function query(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

async function execute(sql, params = []) {
  const [result] = await getPool().execute(sql, params);
  return {
    lastId: result.insertId || null,
    changes: result.affectedRows || 0,
    rowCount: result.affectedRows || 0
  };
}

async function close() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

module.exports = { query, execute, initializeDatabase, close, dbType };
