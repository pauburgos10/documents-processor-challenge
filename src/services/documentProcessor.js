const fileService = require('./fileService');
const { extractStatistics, getMostFrequentWords, generateSummary } = require('../utils/statistics');

class DocumentProcessor {
  async processFile(file) {
    const content = await fileService.readFile(file.path);
    const stats = extractStatistics(content);
    const frequentWords = getMostFrequentWords(stats.words);
    const summary = generateSummary(content);

    return {
      fileName: file.name,
      wordCount: stats.wordCount,
      lineCount: stats.lineCount,
      characterCount: stats.characterCount,
      words: stats.words,
      frequentWords,
      summary
    };
  }

  async processBatch(files) {
    const results = [];
    
    for (const file of files) {
      try {
        const result = await this.processFile(file);
        results.push(result);
      } catch (error) {
        results.push({
          fileName: file.name,
          error: error.message
        });
      }
    }
    
    return results;
  }

  aggregateResults(results) {
    const successfulResults = results.filter(r => !r.error);
    const failedResults = results.filter(r => r.error);
    
    let totalWords = 0;
    let totalLines = 0;
    let totalCharacters = 0;
    const allWords = [];
    const filesProcessed = [];

    successfulResults.forEach(result => {
      totalWords += result.wordCount;
      totalLines += result.lineCount;
      totalCharacters += result.characterCount;
      allWords.push(...result.words);
      filesProcessed.push(result.fileName);
    });

    const mostFrequentWords = getMostFrequentWords(allWords);
    const summary = successfulResults.length > 0
      ? successfulResults.map(r => r.summary).join(' ')
      : '';

    return {
      totalWords,
      totalLines,
      totalCharacters,
      mostFrequentWords,
      filesProcessed,
      failedFiles: failedResults.map(r => ({ name: r.fileName, error: r.error })),
      summary
    };
  }
}

module.exports = new DocumentProcessor();
