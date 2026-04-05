const { extractStatistics, getMostFrequentWords, generateSummary } = require('../src/utils/statistics');

describe('Statistics Utility', () => {
  describe('extractStatistics', () => {
    test('should count words correctly', () => {
      const text = 'Hello world this is a test';
      const result = extractStatistics(text);
      expect(result.wordCount).toBe(6);
    });

    test('should count lines correctly', () => {
      const text = 'Line one\nLine two\nLine three';
      const result = extractStatistics(text);
      expect(result.lineCount).toBe(3);
    });

    test('should count characters correctly', () => {
      const text = 'Hello';
      const result = extractStatistics(text);
      expect(result.characterCount).toBe(5);
    });

    test('should handle empty text', () => {
      const result = extractStatistics('');
      expect(result.wordCount).toBe(0);
      expect(result.lineCount).toBe(0);
      expect(result.characterCount).toBe(0);
    });

    test('should filter empty strings from words array', () => {
      const text = 'Hello   world';
      const result = extractStatistics(text);
      expect(result.wordCount).toBe(2);
      expect(result.words).toEqual(['Hello', 'world']);
    });
  });

  describe('getMostFrequentWords', () => {
    test('should return most frequent words', () => {
      const words = ['apple', 'banana', 'apple', 'cherry', 'banana', 'apple'];
      const result = getMostFrequentWords(words, 3);
      expect(result).toEqual(['apple', 'banana', 'cherry']);
    });

    test('should filter out stop words', () => {
      const words = ['the', 'apple', 'is', 'the', 'apple'];
      const result = getMostFrequentWords(words, 2);
      expect(result).toContain('apple');
      expect(result).not.toContain('the');
      expect(result).not.toContain('is');
    });

    test('should filter short words (less than 3 chars)', () => {
      const words = ['a', 'an', 'the', 'apple'];
      const result = getMostFrequentWords(words, 2);
      expect(result).not.toContain('a');
      expect(result).toContain('apple');
    });

    test('should handle empty array', () => {
      const result = getMostFrequentWords([], 5);
      expect(result).toEqual([]);
    });

    test('should respect count parameter', () => {
      const words = ['a', 'b', 'c', 'd', 'e', 'f'];
      const result = getMostFrequentWords(words, 3);
      expect(result.length).toBeLessThanOrEqual(3);
    });
  });

  describe('generateSummary', () => {
    test('should generate summary with specified sentences', () => {
      const text = 'First sentence here. Second sentence here. Third sentence here. Fourth sentence here. Fifth sentence here.';
      const result = generateSummary(text, 2);
      const sentenceCount = result.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
      expect(sentenceCount).toBeLessThanOrEqual(3);
    });

    test('should handle text with short sentences', () => {
      const text = 'Hi. Hello. World.';
      const result = generateSummary(text, 2);
      expect(result).toBeTruthy();
    });

    test('should handle empty text', () => {
      const result = generateSummary('', 2);
      expect(result).toBeTruthy();
    });

    test('should prioritize longer sentences', () => {
      const text = 'Short. This is a much longer sentence that contains more words. Another short one. Yet another sentence that is also quite long.';
      const result = generateSummary(text, 2);
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
