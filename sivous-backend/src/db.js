import mysql from "mysql2/promise";
import { config } from "./config.js";

let pool;

/**
 * Khởi tạo connection pool
 */
export async function initDB() {
  if (pool) return pool;

  pool = await mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  console.log("✅ MySQL pool created");
  return pool;
}

/**
 * Lấy pool để query
 */
export function getDB() {
  if (!pool) {
    throw new Error("DB pool not initialized. Call initDB() first.");
  }
  return pool;
}
