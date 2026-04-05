const { Process } = require('../src/models/process');
const database = require('../src/services/database');
const logger = require('../src/utils/logger');

describe('Logger', () => {
  test('persists activity logs to the database', async () => {
    const process = new Process({ folder_path: '/tmp', batch_size: 5 });
    process.total_files = 0;
    database.createProcess(process);

    await logger.info(process.id, 'Integration log test', { key: 'value' });

    const logs = database.getLogs(process.id);
    expect(logs.length).toBeGreaterThanOrEqual(1);
    const latest = logs[0];
    expect(latest.message).toBe('Integration log test');
    expect(latest.level).toBe('INFO');
    expect(JSON.parse(latest.metadata)).toEqual({ key: 'value' });
  });
});
