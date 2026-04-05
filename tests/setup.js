const path = require('path');
const fs = require('fs');

const testDataDir = path.join(__dirname, '..', 'data', 'test');
const testDbPath = path.join(__dirname, '..', 'data', 'test_processes.db');

beforeAll(() => {
  if (!fs.existsSync(testDataDir)) {
    fs.mkdirSync(testDataDir, { recursive: true });
  }
});

afterAll(() => {
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
  if (fs.existsSync(testDataDir)) {
    const files = fs.readdirSync(testDataDir);
    files.forEach(file => fs.unlinkSync(path.join(testDataDir, file)));
    fs.rmdirSync(testDataDir);
  }
});
