import Database from 'better-sqlite3';
import path from 'path';

let db: Database.Database;

export function initializeDatabase(testMode = false): Database.Database {
  // Close existing connection if any
  if (db) {
    try {
      db.close();
    } catch (e) {
      // Ignore close errors
    }
  }

  // Use in-memory database for tests, file database for production
  const dbPath = testMode ? ':memory:' : path.join(__dirname, '..', '..', 'booking.db');
  db = new Database(dbPath);

  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      capacity INTEGER NOT NULL CHECK(capacity > 0),
      floor INTEGER NOT NULL,
      amenities TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      title TEXT NOT NULL,
      organizer_email TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('confirmed', 'cancelled')),
      created_at TEXT NOT NULL,
      cancelled_at TEXT,
      FOREIGN KEY (room_id) REFERENCES rooms(id)
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_room_time 
      ON bookings(room_id, start_time, end_time, status);

    CREATE TABLE IF NOT EXISTS idempotency_keys (
      idempotency_key TEXT NOT NULL,
      organizer_email TEXT NOT NULL,
      booking_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (idempotency_key, organizer_email),
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );
  `);

  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    // Auto-initialize for convenience
    return initializeDatabase();
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
  }
}

