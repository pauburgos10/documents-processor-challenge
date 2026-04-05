module.exports = {
  port: process.env.PORT || 3000,
  dataFolder: process.env.DATA_FOLDER || './data',
  dbPath: process.env.DB_PATH || './data/processes.db',
  logPath: process.env.LOG_PATH || './logs/app.log',
  defaultBatchSize: parseInt(process.env.BATCH_SIZE) || 5,
  workerThreads: parseInt(process.env.WORKER_THREADS) || 4,
  supportedExtensions: ['.txt'],
  minFileSize: 1,
  maxFileSize: 10 * 1024 * 1024,
  topWordsCount: 10,
  summarySentences: 3
};
