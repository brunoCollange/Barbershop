const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '../data/barbershop.db');
let db = null;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  initSchema();
  saveDb();
  return db;
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, buffer);
}

function initSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'client',
      email_verified INTEGER DEFAULT 0,
      verification_token TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      duration_minutes INTEGER NOT NULL,
      active INTEGER DEFAULT 1
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_of_week INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      active INTEGER DEFAULT 1
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      reason TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      service_id INTEGER,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Seed admin
  const adminExists = db.exec(`SELECT id FROM users WHERE role='admin' LIMIT 1`);
  if (!adminExists.length || !adminExists[0].values.length) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    db.run(`INSERT INTO users (name, email, password, role, email_verified) VALUES (?, ?, ?, 'admin', 1)`,
      ['Administrador', 'admin@barbearia.com', hash]);
  }

  // Seed services
  const svcExists = db.exec(`SELECT id FROM services LIMIT 1`);
  if (!svcExists.length || !svcExists[0].values.length) {
    db.run(`INSERT INTO services (name, description, price, duration_minutes) VALUES
      ('Corte Clássico', 'Corte tradicional com acabamento perfeito', 45.00, 30),
      ('Barba Completa', 'Modelagem e hidratação da barba', 35.00, 25),
      ('Corte + Barba', 'Combinação completa corte e barba', 70.00, 50),
      ('Pigmentação', 'Cobertura de fios brancos natural', 80.00, 60)`);
  }

  // Seed availability
  const avExists = db.exec(`SELECT id FROM availability LIMIT 1`);
  if (!avExists.length || !avExists[0].values.length) {
    for (let d = 1; d <= 6; d++) {
      db.run(`INSERT INTO availability (day_of_week, start_time, end_time) VALUES (?, '09:00', '19:00')`, [d]);
    }
  }

  saveDb();
}

function query(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  } catch (e) {
    console.error('Query error:', e, sql);
    return [];
  }
}

function run(sql, params = []) {
  try {
    db.run(sql, params);
    saveDb();
    return { lastInsertRowid: db.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] };
  } catch (e) {
    console.error('Run error:', e, sql);
    throw e;
  }
}

module.exports = { getDb, query, run, saveDb };
