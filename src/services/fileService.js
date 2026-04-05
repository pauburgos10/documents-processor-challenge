const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const config = require('../config');

class FileService {
  async scanFolder(folderPath) {
    try {
      const entries = await fs.readdir(folderPath, { withFileTypes: true });
      const files = [];
      
      for (const entry of entries) {
        if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (config.supportedExtensions.includes(ext)) {
            const filePath = path.join(folderPath, entry.name);
            const stats = await fs.stat(filePath);
            files.push({
              name: entry.name,
              path: filePath,
              size: stats.size
            });
          }
        }
      }
      
      return files.sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      throw new Error(`Failed to scan folder: ${error.message}`);
    }
  }

  async readFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } catch (error) {
      throw new Error(`Failed to read file ${filePath}: ${error.message}`);
    }
  }

  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async isDirectory(dirPath) {
    try {
      const stats = await fs.stat(dirPath);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  getBatches(files, batchSize) {
    const batches = [];
    for (let i = 0; i < files.length; i += batchSize) {
      batches.push(files.slice(i, i + batchSize));
    }
    return batches;
  }
}

module.exports = new FileService();
