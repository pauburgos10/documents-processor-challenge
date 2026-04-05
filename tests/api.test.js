const request = require('supertest');
const path = require('path');
const fs = require('fs').promises;
const app = require('../src/app');
const processManager = require('../src/services/processManager');

describe('API Integration Tests', () => {
  const testDir = path.join(__dirname, 'tmp', 'api-integration');
  let createdProcessId;

  beforeAll(async () => {
    await fs.mkdir(testDir, { recursive: true });
    for (let i = 1; i <= 3; i++) {
      await fs.writeFile(
        path.join(testDir, `doc_${i}.txt`),
        `This is test document number ${i}. It contains some content for testing purposes.`
      );
    }
  });

  afterAll(async () => {
    try {
      const files = await fs.readdir(testDir);
      for (const file of files) {
        await fs.unlink(path.join(testDir, file));
      }
      await fs.rmdir(testDir);
    } catch {
      // ignore
    }
  });

  describe('GET /health', () => {
    test('should return health status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('GET /openapi.json', () => {
    test('should return OpenAPI 3 document', async () => {
      const response = await request(app).get('/openapi.json');
      expect(response.status).toBe(200);
      expect(response.body.openapi).toBe('3.0.3');
      expect(response.body.paths).toBeDefined();
      expect(response.body.paths['/process/start']).toBeDefined();
    });
  });

  describe('POST /process/start', () => {
    test('should create and start a new process in one call', async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: 2 });
      
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('process_id');
      expect(response.body.status).toBe('RUNNING');
      expect(response.body).toHaveProperty('started_at');
      expect(response.body.started_at).not.toBeNull();
      expect(response.body.progress.total_files).toBe(3);
      
      createdProcessId = response.body.process_id;
    });

    test('should return 400 for missing folder_path', async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ batch_size: 2 });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toHaveProperty('message');
    });

    test('should return 400 for invalid batch_size', async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: -1 });
      
      expect(response.status).toBe(400);
    });

    test('should return 400 for non-existent folder', async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ folder_path: '/invalid/path' });
      
      expect(response.status).toBe(400);
    });

    test('should accept integer batch_size as numeric string', async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: '2' });
      
      expect(response.status).toBe(201);
      expect(response.body.status).toBe('RUNNING');
    });

    test('should return 400 for decimal or non-integer string batch_size', async () => {
      const r1 = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: '2.5' });
      expect(r1.status).toBe(400);

      const r2 = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: 'abc' });
      expect(r2.status).toBe(400);
    });
  });

  describe('POST /process/start/:process_id', () => {
    test('should return 400 when process is already RUNNING', async () => {
      const response = await request(app)
        .post(`/process/start/${createdProcessId}`);
      
      expect(response.status).toBe(400);
      expect(response.body.error.message).toMatch(/Cannot start/i);
    });

    test('should start an existing PENDING process', async () => {
      const pending = await processManager.createProcess(testDir, 2);
      const response = await request(app)
        .post(`/process/start/${pending.id}`);
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('RUNNING');
      expect(response.body).toHaveProperty('started_at');
    });

    test('should return 404 for non-existent process', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app)
        .post(`/process/start/${fakeId}`);
      
      expect(response.status).toBe(404);
    });

    test('should return 400 for invalid UUID format', async () => {
      const response = await request(app)
        .post('/process/start/invalid-id');
      
      expect(response.status).toBe(400);
    });
  });

  describe('GET /process/status/:process_id', () => {
    test('should return process status', async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const response = await request(app)
        .get(`/process/status/${createdProcessId}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('progress');
      expect(response.body.process_id).toBe(createdProcessId);
    });

    test('should return 404 for non-existent process', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app)
        .get(`/process/status/${fakeId}`);
      
      expect(response.status).toBe(404);
    });
  });

  describe('GET /process/list', () => {
    test('should list all processes', async () => {
      const response = await request(app).get('/process/list');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('processes');
      expect(response.body).toHaveProperty('total');
      expect(Array.isArray(response.body.processes)).toBe(true);
      expect(response.body.total).toBeGreaterThan(0);
    });
  });

  describe('GET /process/logs/:process_id', () => {
    test('should return activity logs for a process', async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));

      const response = await request(app).get(`/process/logs/${createdProcessId}`);

      expect(response.status).toBe(200);
      expect(response.body.process_id).toBe(createdProcessId);
      expect(response.body).toHaveProperty('logs');
      expect(Array.isArray(response.body.logs)).toBe(true);
      expect(response.body.total).toBe(response.body.logs.length);
      expect(response.body.logs.length).toBeGreaterThan(0);
      const newest = response.body.logs[0];
      expect(newest).toHaveProperty('level');
      expect(newest).toHaveProperty('message');
      expect(newest).toHaveProperty('metadata');
      expect(newest).toHaveProperty('created_at');
    });

    test('should respect limit query parameter', async () => {
      const response = await request(app).get(
        `/process/logs/${createdProcessId}?limit=2`
      );

      expect(response.status).toBe(200);
      expect(response.body.logs.length).toBeLessThanOrEqual(2);
      expect(response.body.total).toBe(response.body.logs.length);
    });

    test('should return 404 for non-existent process', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app).get(`/process/logs/${fakeId}`);

      expect(response.status).toBe(404);
    });
  });

  describe('GET /process/results/:process_id', () => {
    test('should return results for completed process', async () => {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const response = await request(app)
        .get(`/process/results/${createdProcessId}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('process_id');
      expect(response.body).toHaveProperty('results');
      expect(response.body.results).toHaveProperty('total_words');
      expect(response.body.results).toHaveProperty('most_frequent_words');
      expect(response.body.results).toHaveProperty('files_processed');
    });

    test('should return 404 for non-existent process', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app)
        .get(`/process/results/${fakeId}`);
      
      expect(response.status).toBe(404);
    });
  });

  describe('POST /process/stop/:process_id', () => {
    let stopTestProcessId;

    beforeAll(async () => {
      const response = await request(app)
        .post('/process/start')
        .send({ folder_path: testDir, batch_size: 2 });
      stopTestProcessId = response.body.process_id;
      await new Promise(resolve => setTimeout(resolve, 500));
    });

    test('should stop a running process', async () => {
      const response = await request(app)
        .post(`/process/stop/${stopTestProcessId}`);
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('STOPPED');
    });

    test('should return 404 for non-existent process', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app)
        .post(`/process/stop/${fakeId}`);
      
      expect(response.status).toBe(404);
    });
  });

  describe('404 Handler', () => {
    test('should return 404 for unknown endpoints', async () => {
      const response = await request(app).get('/unknown/endpoint');
      
      expect(response.status).toBe(404);
      expect(response.body.error.message).toBe('Endpoint not found');
    });
  });
});
