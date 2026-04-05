const fs = require('fs').promises;
const path = require('path');
const fileService = require('../src/services/fileService');

describe('FileService', () => {
  const testDir = path.join(__dirname, 'tmp', 'file-service');

  beforeEach(async () => {
    await fs.mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    try {
      const files = await fs.readdir(testDir);
      for (const file of files) {
        await fs.unlink(path.join(testDir, file));
      }
    } catch {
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
    }
  });

  describe('scanFolder', () => {
    test('should scan folder and find txt files', async () => {
      await fs.writeFile(path.join(testDir, 'test1.txt'), 'content 1');
      await fs.writeFile(path.join(testDir, 'test2.txt'), 'content 2');
      
      const files = await fileService.scanFolder(testDir);
      
      expect(files.length).toBe(2);
      expect(files[0].name).toBe('test1.txt');
      expect(files[1].name).toBe('test2.txt');
    });

    test('should filter out non-txt files', async () => {
      await fs.writeFile(path.join(testDir, 'test.txt'), 'content');
      await fs.writeFile(path.join(testDir, 'test.pdf'), 'content');
      await fs.writeFile(path.join(testDir, 'test.js'), 'content');
      
      const files = await fileService.scanFolder(testDir);
      
      expect(files.length).toBe(1);
      expect(files[0].name).toBe('test.txt');
    });

    test('should return empty array for empty folder', async () => {
      const files = await fileService.scanFolder(testDir);
      expect(files.length).toBe(0);
    });

    test('should sort files alphabetically', async () => {
      await fs.writeFile(path.join(testDir, 'z_file.txt'), 'content');
      await fs.writeFile(path.join(testDir, 'a_file.txt'), 'content');
      await fs.writeFile(path.join(testDir, 'm_file.txt'), 'content');
      
      const files = await fileService.scanFolder(testDir);
      
      expect(files[0].name).toBe('a_file.txt');
      expect(files[1].name).toBe('m_file.txt');
      expect(files[2].name).toBe('z_file.txt');
    });

    test('should include file size in result', async () => {
      const content = 'hello world';
      await fs.writeFile(path.join(testDir, 'size_check.txt'), content);

      const files = await fileService.scanFolder(testDir);
      const entry = files.find((f) => f.name === 'size_check.txt');

      expect(entry).toBeDefined();
      expect(entry.size).toBe(Buffer.byteLength(content, 'utf8'));
    });

    test('should throw error for invalid folder', async () => {
      await expect(fileService.scanFolder('/invalid/path')).rejects.toThrow();
    });
  });

  describe('readFile', () => {
    test('should read file content', async () => {
      const testPath = path.join(testDir, 'read_test.txt');
      await fs.writeFile(testPath, 'Hello World');
      
      const content = await fileService.readFile(testPath);
      
      expect(content).toBe('Hello World');
    });

    test('should throw error for non-existent file', async () => {
      await expect(fileService.readFile('/invalid/file.txt')).rejects.toThrow();
    });
  });

  describe('fileExists', () => {
    test('should return true for existing file', async () => {
      const testPath = path.join(testDir, 'exists.txt');
      await fs.writeFile(testPath, 'content');
      
      const exists = await fileService.fileExists(testPath);
      
      expect(exists).toBe(true);
    });

    test('should return false for non-existent file', async () => {
      const exists = await fileService.fileExists('/invalid/file.txt');
      expect(exists).toBe(false);
    });
  });

  describe('isDirectory', () => {
    test('should return true for directory', async () => {
      const isDir = await fileService.isDirectory(testDir);
      expect(isDir).toBe(true);
    });

    test('should return false for file', async () => {
      const testPath = path.join(testDir, 'file.txt');
      await fs.writeFile(testPath, 'content');
      
      const isDir = await fileService.isDirectory(testPath);
      
      expect(isDir).toBe(false);
    });

    test('should return false for non-existent path', async () => {
      const isDir = await fileService.isDirectory('/invalid/path');
      expect(isDir).toBe(false);
    });
  });

  describe('getBatches', () => {
    test('should split files into batches', () => {
      const files = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'];
      const batches = fileService.getBatches(files, 3);
      
      expect(batches.length).toBe(3);
      expect(batches[0]).toEqual(['f1', 'f2', 'f3']);
      expect(batches[1]).toEqual(['f4', 'f5', 'f6']);
      expect(batches[2]).toEqual(['f7']);
    });

    test('should handle batch size equal to files count', () => {
      const files = ['f1', 'f2', 'f3'];
      const batches = fileService.getBatches(files, 3);
      
      expect(batches.length).toBe(1);
      expect(batches[0]).toEqual(['f1', 'f2', 'f3']);
    });

    test('should handle empty array', () => {
      const batches = fileService.getBatches([], 5);
      
      expect(batches.length).toBe(0);
    });

    test('should handle batch size larger than files', () => {
      const files = ['f1', 'f2'];
      const batches = fileService.getBatches(files, 10);
      
      expect(batches.length).toBe(1);
      expect(batches[0]).toEqual(['f1', 'f2']);
    });
  });
});
