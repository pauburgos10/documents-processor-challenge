const fs = require('fs').promises;
const path = require('path');
const documentProcessor = require('../src/services/documentProcessor');
const fileService = require('../src/services/fileService');

describe('DocumentProcessor', () => {
  const testDir = path.join(__dirname, 'tmp', 'document-processor');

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

  describe('processFile', () => {
    test('should process file and extract statistics', async () => {
      const testPath = path.join(testDir, 'test.txt');
      await fs.writeFile(testPath, 'Hello world this is a test file with some content');
      
      const file = { name: 'test.txt', path: testPath };
      const result = await documentProcessor.processFile(file);
      
      expect(result.fileName).toBe('test.txt');
      expect(result.wordCount).toBe(10);
      expect(result.lineCount).toBe(1);
      expect(result.characterCount).toBe(49);
      expect(result.frequentWords).toBeInstanceOf(Array);
      expect(result.summary).toBeTruthy();
    });

    test('should count multiple lines correctly', async () => {
      const testPath = path.join(testDir, 'multiline.txt');
      await fs.writeFile(testPath, 'Line one\nLine two\nLine three');
      
      const file = { name: 'multiline.txt', path: testPath };
      const result = await documentProcessor.processFile(file);
      
      expect(result.lineCount).toBe(3);
    });
  });

  describe('processBatch', () => {
    test('should process multiple files', async () => {
      await fs.writeFile(path.join(testDir, 'file1.txt'), 'Content of file one');
      await fs.writeFile(path.join(testDir, 'file2.txt'), 'Content of file two');
      await fs.writeFile(path.join(testDir, 'file3.txt'), 'Content of file three');
      
      const files = await fileService.scanFolder(testDir);
      const results = await documentProcessor.processBatch(files);
      
      expect(results.length).toBe(3);
      expect(results.every(r => !r.error)).toBe(true);
      expect(results[0].wordCount).toBeGreaterThan(0);
    });

    test('should handle errors gracefully', async () => {
      const badFile = { name: 'nonexistent.txt', path: '/invalid/path.txt' };
      const results = await documentProcessor.processBatch([badFile]);
      
      expect(results.length).toBe(1);
      expect(results[0].error).toBeTruthy();
      expect(results[0].fileName).toBe('nonexistent.txt');
    });
  });

  describe('aggregateResults', () => {
    test('should aggregate statistics from multiple files', () => {
      const results = [
        { wordCount: 10, lineCount: 2, characterCount: 50, words: ['word', 'test'], fileName: 'file1.txt', summary: 'Summary 1' },
        { wordCount: 20, lineCount: 4, characterCount: 100, words: ['another', 'test'], fileName: 'file2.txt', summary: 'Summary 2' }
      ];
      
      const aggregated = documentProcessor.aggregateResults(results);
      
      expect(aggregated.totalWords).toBe(30);
      expect(aggregated.totalLines).toBe(6);
      expect(aggregated.totalCharacters).toBe(150);
      expect(aggregated.filesProcessed).toEqual(['file1.txt', 'file2.txt']);
    });

    test('should track failed files', () => {
      const results = [
        { wordCount: 10, lineCount: 2, characterCount: 50, words: ['word'], fileName: 'good.txt', summary: 'Summary' },
        { error: 'File not found', fileName: 'bad.txt' }
      ];
      
      const aggregated = documentProcessor.aggregateResults(results);
      
      expect(aggregated.totalWords).toBe(10);
      expect(aggregated.failedFiles.length).toBe(1);
      expect(aggregated.failedFiles[0].name).toBe('bad.txt');
    });

    test('should return most frequent words across all files', () => {
      const results = [
        { wordCount: 5, lineCount: 1, characterCount: 30, words: ['apple', 'apple', 'banana'], fileName: 'f1.txt', summary: 'S1' },
        { wordCount: 5, lineCount: 1, characterCount: 30, words: ['apple', 'cherry', 'cherry'], fileName: 'f2.txt', summary: 'S2' }
      ];
      
      const aggregated = documentProcessor.aggregateResults(results);
      
      expect(aggregated.mostFrequentWords).toBeInstanceOf(Array);
      expect(aggregated.mostFrequentWords.length).toBeGreaterThan(0);
    });

    test('should handle empty results', () => {
      const aggregated = documentProcessor.aggregateResults([]);
      
      expect(aggregated.totalWords).toBe(0);
      expect(aggregated.totalLines).toBe(0);
      expect(aggregated.filesProcessed).toEqual([]);
      expect(aggregated.summary).toBe('');
    });

    test('should generate combined summary', () => {
      const results = [
        { wordCount: 5, lineCount: 1, characterCount: 30, words: ['word'], fileName: 'f1.txt', summary: 'First summary' },
        { wordCount: 5, lineCount: 1, characterCount: 30, words: ['word'], fileName: 'f2.txt', summary: 'Second summary' }
      ];
      
      const aggregated = documentProcessor.aggregateResults(results);
      
      expect(aggregated.summary).toContain('First summary');
      expect(aggregated.summary).toContain('Second summary');
    });
  });
});
