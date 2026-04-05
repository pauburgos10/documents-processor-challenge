const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');

class DatabaseService {
  constructor() {
    const dbDir = path.dirname(config.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    this.db = new Database(config.dbPath);
    this.init();
  }

  init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS processes (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL DEFAULT 'PENDING',
        total_files INTEGER DEFAULT 0,
        processed_files INTEGER DEFAULT 0,
        percentage INTEGER DEFAULT 0,
        folder_path TEXT,
        batch_size INTEGER DEFAULT 5,
        started_at TEXT,
        completed_at TEXT,
        estimated_completion TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        process_id TEXT NOT NULL,
        total_words INTEGER DEFAULT 0,
        total_lines INTEGER DEFAULT 0,
        total_characters INTEGER DEFAULT 0,
        most_frequent_words TEXT,
        files_processed TEXT,
        summary TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (process_id) REFERENCES processes(id)
      );

      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        process_id TEXT,
        level TEXT NOT NULL,
        message TEXT NOT NULL,
        metadata TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (process_id) REFERENCES processes(id)
      );

      CREATE INDEX IF NOT EXISTS idx_processes_status ON processes(status);
      CREATE INDEX IF NOT EXISTS idx_logs_process_id ON logs(process_id);
    `);
    this.migrateProcessesTable();
  }

  migrateProcessesTable() {
    const columns = this.db.prepare('PRAGMA table_info(processes)').all();
    if (!columns.some((c) => c.name === 'error_message')) {
      this.db.exec('ALTER TABLE processes ADD COLUMN error_message TEXT');
    }
  }

  createProcess(process) {
    const stmt = this.db.prepare(`
      INSERT INTO processes (id, status, folder_path, batch_size, total_files)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      process.id,
      process.status || 'PENDING',
      process.folder_path,
      process.batch_size,
      process.total_files || 0
    );
  }

  getProcess(id) {
    const stmt = this.db.prepare('SELECT * FROM processes WHERE id = ?');
    return stmt.get(id);
  }

  getAllProcesses() {
    const stmt = this.db.prepare('SELECT * FROM processes ORDER BY created_at DESC');
    return stmt.all();
  }

  updateProcess(id, updates) {
    const fields = Object.keys(updates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.values(updates);
    values.push(id);
    
    const stmt = this.db.prepare(`
      UPDATE processes 
      SET ${fields}, updated_at = datetime('now')
      WHERE id = ?
    `);
    return stmt.run(...values);
  }

  deleteProcess(id) {
    const stmt = this.db.prepare('DELETE FROM processes WHERE id = ?');
    return stmt.run(id);
  }

  saveResult(result) {
    const stmt = this.db.prepare(`
      INSERT INTO results (process_id, total_words, total_lines, total_characters, 
                          most_frequent_words, files_processed, summary)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      result.process_id,
      result.total_words,
      result.total_lines,
      result.total_characters,
      JSON.stringify(result.most_frequent_words),
      JSON.stringify(result.files_processed),
      result.summary
    );
  }

  getResult(process_id) {
    const stmt = this.db.prepare('SELECT * FROM results WHERE process_id = ?');
    const result = stmt.get(process_id);
    if (result) {
      result.most_frequent_words = JSON.parse(result.most_frequent_words || '[]');
      result.files_processed = JSON.parse(result.files_processed || '[]');
    }
    return result;
  }

  addLog(log) {
    const stmt = this.db.prepare(`
      INSERT INTO logs (process_id, level, message, metadata)
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(
      log.process_id,
      log.level,
      log.message,
      JSON.stringify(log.metadata || {})
    );
  }

  getLogs(process_id, limit = null) {
    const cap =
      limit != null && Number.isFinite(Number(limit)) && Number(limit) > 0
        ? Math.min(Math.floor(Number(limit)), 500)
        : null;
    if (cap != null) {
      const stmt = this.db.prepare(
        'SELECT * FROM logs WHERE process_id = ? ORDER BY created_at DESC LIMIT ?'
      );
      return stmt.all(process_id, cap);
    }
    const stmt = this.db.prepare(
      'SELECT * FROM logs WHERE process_id = ? ORDER BY created_at DESC'
    );
    return stmt.all(process_id);
  }

  close() {
    this.db.close();
  }
}

module.exports = new DatabaseService();
