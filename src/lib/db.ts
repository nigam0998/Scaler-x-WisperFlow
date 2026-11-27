import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Use /data for Docker volume, fallback to project root for local dev
const DB_DIR = process.env.DB_PATH || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'hisabbol.db');

// Ensure the data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_FILE);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeDb(db);
  }
  return db;
}

function initializeDb(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL COLLATE NOCASE,
      phone TEXT DEFAULT '',
      balance REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('CREDIT', 'PAYMENT')),
      amount REAL NOT NULL CHECK(amount > 0),
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_customer ON transactions(customer_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
  `);

  // Seed demo data only if no customers exist
  const count = database.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number };
  if (count.count === 0) {
    seedDemoData(database);
  }
}

function seedDemoData(database: Database.Database): void {
  const insertCustomer = database.prepare(
    'INSERT INTO customers (name, phone, balance) VALUES (?, ?, ?)'
  );
  const insertTransaction = database.prepare(
    'INSERT INTO transactions (customer_id, type, amount, description, created_at) VALUES (?, ?, ?, ?, ?)'
  );

  const seed = database.transaction(() => {
    // Demo customers
    insertCustomer.run('Ramesh Kumar', '9876543210', 1500);
    insertCustomer.run('Suresh Sharma', '9876543211', 800);
    insertCustomer.run('Priya Patel', '9876543212', 2200);
    insertCustomer.run('Amit Singh', '9876543213', 0);
    insertCustomer.run('Geeta Devi', '9876543214', 450);

    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    // Demo transactions for Ramesh (balance: 1500)
    insertTransaction.run(1, 'CREDIT', 2000, 'Grocery items - udhaar (Demo)', `${yesterday} 10:30:00`);
    insertTransaction.run(1, 'PAYMENT', 500, 'Partial payment received (Demo)', `${yesterday} 16:00:00`);

    // Demo transactions for Suresh (balance: 800)
    insertTransaction.run(2, 'CREDIT', 1200, 'Monthly ration (Demo)', `${yesterday} 11:00:00`);
    insertTransaction.run(2, 'PAYMENT', 400, 'Cash payment (Demo)', `${today} 09:00:00`);

    // Demo transactions for Priya (balance: 2200)
    insertTransaction.run(3, 'CREDIT', 2200, 'Festival shopping (Demo)', `${today} 10:15:00`);

    // Demo transactions for Amit (balance: 0)
    insertTransaction.run(4, 'CREDIT', 500, 'Small purchase (Demo)', `${yesterday} 14:00:00`);
    insertTransaction.run(4, 'PAYMENT', 500, 'Full payment cleared (Demo)', `${today} 11:30:00`);

    // Demo transactions for Geeta (balance: 450)
    insertTransaction.run(5, 'CREDIT', 450, 'Vegetables and fruits (Demo)', `${today} 08:00:00`);
  });

  seed();
}

// ============ CUSTOMER OPERATIONS ============

export interface Customer {
  id: number;
  name: string;
  phone: string;
  balance: number;
  created_at: string;
  updated_at: string;
}

export function getAllCustomers(): Customer[] {
  return getDb().prepare('SELECT * FROM customers ORDER BY name ASC').all() as Customer[];
}

export function getCustomerById(id: number): Customer | undefined {
  return getDb().prepare('SELECT * FROM customers WHERE id = ?').get(id) as Customer | undefined;
}

export function searchCustomers(query: string): Customer[] {
  return getDb()
    .prepare('SELECT * FROM customers WHERE name LIKE ? ORDER BY name ASC')
    .all(`%${query}%`) as Customer[];
}

export function findCustomerByName(name: string): Customer[] {
  // Try exact match first, then fuzzy
  const exact = getDb()
    .prepare('SELECT * FROM customers WHERE LOWER(name) = LOWER(?)')
    .all(name) as Customer[];
  if (exact.length > 0) return exact;

  // Fuzzy: match if any part of the name matches
  const parts = name.trim().split(/\s+/);
  const fuzzy = getDb()
    .prepare('SELECT * FROM customers WHERE ' + parts.map(() => 'name LIKE ?').join(' OR '))
    .all(...parts.map(p => `%${p}%`)) as Customer[];
  return fuzzy;
}

export function createCustomer(name: string, phone: string = ''): Customer {
  const result = getDb()
    .prepare('INSERT INTO customers (name, phone, balance) VALUES (?, ?, 0)')
    .run(name.trim(), phone.trim());
  return getCustomerById(Number(result.lastInsertRowid))!;
}

export function updateCustomer(id: number, name: string, phone: string): Customer | undefined {
  getDb()
    .prepare("UPDATE customers SET name = ?, phone = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
    .run(name.trim(), phone.trim(), id);
  return getCustomerById(id);
}

// ============ TRANSACTION OPERATIONS ============

export interface Transaction {
  id: number;
  customer_id: number;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  description: string;
  created_at: string;
  customer_name?: string;
}

export function createTransaction(
  customerId: number,
  type: 'CREDIT' | 'PAYMENT',
  amount: number,
  description: string = ''
): Transaction {
  const database = getDb();
  const txn = database.transaction(() => {
    // Insert transaction
    const result = database
      .prepare('INSERT INTO transactions (customer_id, type, amount, description) VALUES (?, ?, ?, ?)')
      .run(customerId, type, amount, description);

    // Update customer balance
    if (type === 'CREDIT') {
      database.prepare('UPDATE customers SET balance = balance + ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?').run(amount, customerId);
    } else {
      database.prepare('UPDATE customers SET balance = balance - ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?').run(amount, customerId);
    }

    return result.lastInsertRowid;
  });

  const txnId = txn();
  const transaction = database
    .prepare('SELECT t.*, c.name as customer_name FROM transactions t JOIN customers c ON t.customer_id = c.id WHERE t.id = ?')
    .get(Number(txnId)) as Transaction;
  return transaction;
}

export function getTransactions(filters?: {
  type?: string;
  date?: string;
  customerId?: number;
  limit?: number;
}): Transaction[] {
  let query = 'SELECT t.*, c.name as customer_name FROM transactions t JOIN customers c ON t.customer_id = c.id';
  const conditions: string[] = [];
  const params: any[] = [];

  if (filters?.type && (filters.type === 'CREDIT' || filters.type === 'PAYMENT')) {
    conditions.push('t.type = ?');
    params.push(filters.type);
  }
  if (filters?.date) {
    conditions.push("date(t.created_at) = date(?)");
    params.push(filters.date);
  }
  if (filters?.customerId) {
    conditions.push('t.customer_id = ?');
    params.push(filters.customerId);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY t.created_at DESC';

  if (filters?.limit) {
    query += ' LIMIT ?';
    params.push(filters.limit);
  }

  return getDb().prepare(query).all(...params) as Transaction[];
}

export function getCustomerTransactions(customerId: number): Transaction[] {
  return getDb()
    .prepare('SELECT t.*, c.name as customer_name FROM transactions t JOIN customers c ON t.customer_id = c.id WHERE t.customer_id = ? ORDER BY t.created_at DESC')
    .all(customerId) as Transaction[];
}

// ============ DASHBOARD / REPORTS ============

export interface DashboardStats {
  totalOutstanding: number;
  totalCustomers: number;
  todayCredit: number;
  todayPayments: number;
  todayTransactions: number;
  recentTransactions: Transaction[];
  topDebtors: Customer[];
}

export function getDashboardStats(): DashboardStats {
  const database = getDb();
  const today = new Date().toISOString().split('T')[0];

  const outstanding = database.prepare('SELECT COALESCE(SUM(balance), 0) as total FROM customers WHERE balance > 0').get() as { total: number };
  const customerCount = database.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number };

  const todayCreditResult = database.prepare(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'CREDIT' AND date(created_at) = date(?)"
  ).get(today) as { total: number };

  const todayPaymentResult = database.prepare(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'PAYMENT' AND date(created_at) = date(?)"
  ).get(today) as { total: number };

  const todayTxnCount = database.prepare(
    "SELECT COUNT(*) as count FROM transactions WHERE date(created_at) = date(?)"
  ).get(today) as { count: number };

  const recentTransactions = database.prepare(
    'SELECT t.*, c.name as customer_name FROM transactions t JOIN customers c ON t.customer_id = c.id ORDER BY t.created_at DESC LIMIT 10'
  ).all() as Transaction[];

  const topDebtors = database.prepare(
    'SELECT * FROM customers WHERE balance > 0 ORDER BY balance DESC LIMIT 5'
  ).all() as Customer[];

  return {
    totalOutstanding: outstanding.total,
    totalCustomers: customerCount.count,
    todayCredit: todayCreditResult.total,
    todayPayments: todayPaymentResult.total,
    todayTransactions: todayTxnCount.count,
    recentTransactions,
    topDebtors,
  };
}

export function getReportData() {
  const database = getDb();
  const today = new Date().toISOString().split('T')[0];

  const stats = getDashboardStats();

  const allCustomerBalances = database.prepare(
    'SELECT id, name, phone, balance FROM customers ORDER BY balance DESC'
  ).all() as Customer[];

  const totalTransactions = database.prepare('SELECT COUNT(*) as count FROM transactions').get() as { count: number };

  const totalCredit = database.prepare(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'CREDIT'"
  ).get() as { total: number };

  const totalPaymentsReceived = database.prepare(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'PAYMENT'"
  ).get() as { total: number };

  // Last 7 days daily breakdown
  const dailyBreakdown = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

    const credit = database.prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'CREDIT' AND date(created_at) = date(?)"
    ).get(dateStr) as { total: number };
    const payment = database.prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'PAYMENT' AND date(created_at) = date(?)"
    ).get(dateStr) as { total: number };

    dailyBreakdown.push({
      date: dateStr,
      label: dayLabel,
      credit: credit.total,
      payment: payment.total,
    });
  }

  return {
    ...stats,
    allCustomerBalances,
    totalTransactions: totalTransactions.count,
    totalCredit: totalCredit.total,
    totalPaymentsReceived: totalPaymentsReceived.total,
    dailyBreakdown,
  };
}
