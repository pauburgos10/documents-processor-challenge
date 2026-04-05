const path = require('path');
const fs = require('fs');

// Set before any test file imports `src/` (each Jest worker gets its own DB directory).
const jestDataRoot = path.join(__dirname, '..', 'data', 'jest', `worker-${process.pid}`);
fs.mkdirSync(jestDataRoot, { recursive: true });
process.env.DB_PATH = path.join(jestDataRoot, 'processes.db');
process.env.LOG_PATH = path.join(jestDataRoot, 'app.test.log');

afterAll(() => {
  try {
    fs.rmSync(jestDataRoot, { recursive: true, force: true });
  } catch {
    // ignore
  }
});
