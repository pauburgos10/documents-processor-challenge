const { Process, ProcessStatus } = require('../src/models/process');

describe('Process Model', () => {
  describe('constructor', () => {
    test('should create process with default values', () => {
      const process = new Process({ folder_path: '/test', batch_size: 5 });
      expect(process.status).toBe(ProcessStatus.PENDING);
      expect(process.total_files).toBe(0);
      expect(process.processed_files).toBe(0);
      expect(process.percentage).toBe(0);
    });

    test('should generate unique UUID', () => {
      const process1 = new Process({});
      const process2 = new Process({});
      expect(process1.id).not.toBe(process2.id);
      expect(process1.id).toMatch(/^[0-9a-f-]{36}$/i);
    });

    test('should set folder_path and batch_size', () => {
      const process = new Process({ folder_path: '/data', batch_size: 10 });
      expect(process.folder_path).toBe('/data');
      expect(process.batch_size).toBe(10);
    });
  });

  describe('toJSON', () => {
    test('should serialize process correctly', () => {
      const process = new Process({ folder_path: '/test', batch_size: 5 });
      const json = process.toJSON();
      
      expect(json).toHaveProperty('process_id');
      expect(json).toHaveProperty('status', 'PENDING');
      expect(json).toHaveProperty('progress');
      expect(json.progress).toHaveProperty('total_files', 0);
      expect(json.progress).toHaveProperty('processed_files', 0);
      expect(json.progress).toHaveProperty('percentage', 0);
      expect(json).toHaveProperty('started_at', null);
      expect(json).toHaveProperty('completed_at', null);
      expect(json).toHaveProperty('results', null);
    });
  });

  describe('fromDatabase', () => {
    test('should create Process from database row', () => {
      const row = {
        id: 'test-uuid',
        status: 'RUNNING',
        total_files: 10,
        processed_files: 5,
        percentage: 50,
        folder_path: '/data',
        batch_size: 5,
        started_at: '2024-01-15T10:00:00Z',
        completed_at: null,
        estimated_completion: '2024-01-15T10:30:00Z',
        created_at: '2024-01-15T09:00:00Z',
        error_message: null
      };
      
      const process = Process.fromDatabase(row);
      expect(process.id).toBe('test-uuid');
      expect(process.status).toBe('RUNNING');
      expect(process.total_files).toBe(10);
      expect(process.processed_files).toBe(5);
      expect(process.percentage).toBe(50);
    });

    test('should return null for null row', () => {
      const process = Process.fromDatabase(null);
      expect(process).toBeNull();
    });
  });

  describe('canTransitionTo', () => {
    test('PENDING can transition to RUNNING or STOPPED', () => {
      const process = new Process({});
      expect(process.canTransitionTo(ProcessStatus.RUNNING)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.STOPPED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.COMPLETED)).toBe(false);
    });

    test('RUNNING can transition to PAUSED, COMPLETED, FAILED, or STOPPED', () => {
      const process = new Process({});
      process.status = ProcessStatus.RUNNING;
      
      expect(process.canTransitionTo(ProcessStatus.PAUSED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.COMPLETED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.FAILED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.STOPPED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.PENDING)).toBe(false);
    });

    test('PAUSED can transition to RUNNING or STOPPED', () => {
      const process = new Process({});
      process.status = ProcessStatus.PAUSED;
      
      expect(process.canTransitionTo(ProcessStatus.RUNNING)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.STOPPED)).toBe(true);
      expect(process.canTransitionTo(ProcessStatus.COMPLETED)).toBe(false);
    });

    test('COMPLETED cannot transition to any state', () => {
      const process = new Process({});
      process.status = ProcessStatus.COMPLETED;
      
      expect(process.canTransitionTo(ProcessStatus.RUNNING)).toBe(false);
      expect(process.canTransitionTo(ProcessStatus.PAUSED)).toBe(false);
      expect(process.canTransitionTo(ProcessStatus.STOPPED)).toBe(false);
    });

    test('FAILED cannot transition to any state', () => {
      const process = new Process({});
      process.status = ProcessStatus.FAILED;
      
      expect(process.canTransitionTo(ProcessStatus.RUNNING)).toBe(false);
      expect(process.canTransitionTo(ProcessStatus.COMPLETED)).toBe(false);
    });

    test('STOPPED cannot transition to any state', () => {
      const process = new Process({});
      process.status = ProcessStatus.STOPPED;
      
      expect(process.canTransitionTo(ProcessStatus.RUNNING)).toBe(false);
      expect(process.canTransitionTo(ProcessStatus.COMPLETED)).toBe(false);
    });
  });
});
