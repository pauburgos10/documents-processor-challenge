const fs = require('fs').promises;
const path = require('path');
const config = require('../config');
const database = require('../services/database');

const LogLevel = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR'
};

class Logger {
  constructor() {
    this.logPath = config.logPath;
  }

  async ensureLogDirectory() {
    const logDir = path.dirname(this.logPath);
    try {
      await fs.access(logDir);
    } catch {
      await fs.mkdir(logDir, { recursive: true });
    }
  }

  formatMessage(level, message, metadata) {
    const timestamp = new Date().toISOString();
    const metaStr = metadata ? ` ${JSON.stringify(metadata)}` : '';
    return `[${timestamp}] [${level}] ${message}${metaStr}\n`;
  }

  async writeLog(level, message, metadata = {}) {
    try {
      await this.ensureLogDirectory();
      const formatted = this.formatMessage(level, message, metadata);
      await fs.appendFile(this.logPath, formatted);
    } catch (error) {
      console.error('Failed to write log:', error.message);
    }
  }

  persistActivityLog(processId, level, message, metadata = {}) {
    try {
      database.addLog({
        process_id: processId || null,
        level,
        message,
        metadata
      });
    } catch (error) {
      console.error('Failed to persist log to database:', error.message);
    }
  }

  async log(processId, level, message, metadata = {}) {
    console.log(this.formatMessage(level, message, metadata).trim());
    this.persistActivityLog(processId, level, message, metadata);
    await this.writeLog(level, `[Process: ${processId}] ${message}`, metadata);
  }

  debug(processId, message, metadata) {
    return this.log(processId, LogLevel.DEBUG, message, metadata);
  }

  info(processId, message, metadata) {
    return this.log(processId, LogLevel.INFO, message, metadata);
  }

  warn(processId, message, metadata) {
    return this.log(processId, LogLevel.WARN, message, metadata);
  }

  error(processId, message, metadata) {
    return this.log(processId, LogLevel.ERROR, message, metadata);
  }
}

module.exports = new Logger();
