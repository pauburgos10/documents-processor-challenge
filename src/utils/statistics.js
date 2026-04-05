const config = require('../config');

function extractStatistics(text) {
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  const characters = text.length;

  return {
    wordCount: words.length,
    lineCount: lines.length,
    characterCount: characters,
    words: words
  };
}

function getMostFrequentWords(words, count = config.topWordsCount) {
  const wordFrequency = {};
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'it', 'its', 'this',
    'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'what',
    'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'all',
    'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
    'just', 'into', 'out', 'up', 'down', 'off', 'over', 'under', 'again',
    'then', 'once', 'here', 'there', 'about', 'after', 'before', 'between'
  ]);

  words.forEach(word => {
    const normalized = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalized.length > 2 && !stopWords.has(normalized)) {
      wordFrequency[normalized] = (wordFrequency[normalized] || 0) + 1;
    }
  });

  return Object.entries(wordFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([word]) => word);
}

function generateSummary(text, sentencesCount = config.summarySentences) {
  const cleanText = text.replace(/\s+/g, ' ').trim();
  const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 20);
  
  if (sentences.length <= sentencesCount) {
    return sentences.join('. ').trim() + '.';
  }

  const sentenceScores = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().split(/\s+/);
    let score = 0;
    
    words.forEach(word => {
      if (word.length > 7) score += 1;
    });
    
    if (index === 0) score += 2;
    if (index === sentences.length - 1) score += 1;
    
    return { sentence: sentence.trim(), score, index };
  });

  return sentenceScores
    .sort((a, b) => b.score - a.score)
    .slice(0, sentencesCount)
    .sort((a, b) => a.index - b.index)
    .map(item => item.sentence)
    .join('. ') + '.';
}

module.exports = {
  extractStatistics,
  getMostFrequentWords,
  generateSummary
};
