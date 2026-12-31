const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true"
    ? { rejectUnauthorized: false }
    : false
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS foods (
      id TEXT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      description TEXT NOT NULL,
      price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
      image TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      rating NUMERIC(3,2) DEFAULT 4.8,
      prep_time VARCHAR(50) DEFAULT '20-30 min',
      featured BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment VARCHAR(500) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name VARCHAR(100) NOT NULL,
      customer_phone VARCHAR(30) NOT NULL,
      customer_address VARCHAR(500) NOT NULL,
      total NUMERIC(10,2) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'received'
        CHECK (status IN ('received','preparing','delivered','cancelled')),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      food_id TEXT NOT NULL REFERENCES foods(id),
      name VARCHAR(150) NOT NULL,
      price NUMERIC(10,2) NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99)
    );
  `);
}

module.exports = { pool, initDb };
