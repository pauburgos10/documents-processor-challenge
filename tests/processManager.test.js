const path = require('path');
const fs = require('fs').promises;
const fileService = require('../src/services/fileService');
const processManager = require('../src/services/processManager');
const database = require('../src/services/database');

describe('ProcessManager', () => {
  const testDir = path.join(__dirname, 'tmp', 'process-manager-fail');

  beforeAll(async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(path.join(testDir, 'a.txt'), 'hello world sample text');
  });

  afterAll(async () => {
    try {
      const files = await fs.readdir(testDir);
      for (const f of files) {
        await fs.unlink(path.join(testDir, f));
      }
      await fs.rmdir(testDir);
    } catch {
      // ignore
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('marks process FAILED and persists error when executeProcess throws', async () => {
    const process = await processManager.createProcess(testDir, 5);

    jest
      .spyOn(fileService, 'scanFolder')
      .mockRejectedValue(new Error('Simulated scan failure'));

    await processManager.startProcess(process.id);

    await new Promise((r) => setTimeout(r, 300));

    const row = database.getProcess(process.id);
    expect(row.status).toBe('FAILED');
    expect(row.error_message).toBe('Simulated scan failure');

    const status = processManager.getProcessStatus(process.id);
    expect(status.status).toBe('FAILED');
    expect(status.error_message).toBe('Simulated scan failure');
    expect(status.toJSON().error_message).toBe('Simulated scan failure');

    expect(() => processManager.getProcessResults(process.id)).toThrow(/Process failed/);
  });
});
