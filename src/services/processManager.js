const { Process, ProcessStatus } = require('../models/process');
const database = require('./database');
const fileService = require('./fileService');
const documentProcessor = require('./documentProcessor');
const logger = require('../utils/logger');
const processEvents = require('../realtime/processEvents');

function notifyProcessUpdate(processId) {
  processEvents.emit('process:update', processId);
}

class ProcessManager {
  constructor() {
    this.activeProcesses = new Map();
    this.processIntervals = new Map();
  }

  async createProcess(folder_path, batch_size = 5) {
    const isDir = await fileService.isDirectory(folder_path);
    if (!isDir) {
      throw new Error(`Invalid folder path: ${folder_path} is not a directory`);
    }

    const files = await fileService.scanFolder(folder_path);
    if (files.length === 0) {
      throw new Error(`No supported files found in: ${folder_path}`);
    }

    const process = new Process({ folder_path, batch_size });
    process.total_files = files.length;

    database.createProcess(process);
    await logger.info(process.id, 'Process created', { 
      folder_path, 
      batch_size, 
      total_files: files.length 
    });

    notifyProcessUpdate(process.id);
    return process;
  }

  /**
   * Create a process and begin processing in one step (primary API flow).
   */
  async createAndStartProcess(folder_path, batch_size = 5) {
    const process = await this.createProcess(folder_path, batch_size);
    return this.startProcess(process.id);
  }

  async startProcess(processId) {
    const row = database.getProcess(processId);
    if (!row) {
      throw new Error(`Process not found: ${processId}`);
    }

    const process = Process.fromDatabase(row);
    
    if (!process.canTransitionTo(ProcessStatus.RUNNING)) {
      throw new Error(`Cannot start process in ${process.status} state`);
    }

    process.status = ProcessStatus.RUNNING;
    process.started_at = new Date().toISOString();
    process.estimated_completion = this.estimateCompletion(process.total_files, process.batch_size);

    database.updateProcess(processId, {
      status: process.status,
      started_at: process.started_at,
      estimated_completion: process.estimated_completion
    });

    this.activeProcesses.set(processId, process);
    await logger.info(processId, 'Process started', { total_files: process.total_files });
    notifyProcessUpdate(processId);

    this.executeProcess(process);

    return process;
  }

  estimateCompletion(totalFiles, batchSize) {
    const batches = Math.ceil(totalFiles / batchSize);
    const estimatedSeconds = batches * 2;
    const completion = new Date();
    completion.setSeconds(completion.getSeconds() + estimatedSeconds);
    return completion.toISOString();
  }

  async executeProcess(process) {
    try {
      const files = await fileService.scanFolder(process.folder_path);
      const batches = fileService.getBatches(files, process.batch_size);

      let processedCount = 0;
      const allResults = [];

      for (const batch of batches) {
        if (!this.activeProcesses.has(process.id)) {
          await logger.info(process.id, 'Process stopped by user');
          break;
        }

        const currentProcess = this.activeProcesses.get(process.id);
        if (currentProcess.status === ProcessStatus.PAUSED) {
          await logger.info(process.id, 'Process paused, waiting...');
          await this.waitForResume(process.id);
        }

        if (!this.activeProcesses.has(process.id)) {
          break;
        }

        const batchResults = await documentProcessor.processBatch(batch);
        allResults.push(...batchResults);
        processedCount += batch.length;

        const percentage = Math.round((processedCount / process.total_files) * 100);
        process.processed_files = processedCount;
        process.percentage = percentage;

        database.updateProcess(process.id, {
          processed_files: processedCount,
          percentage
        });
        notifyProcessUpdate(process.id);

        await logger.info(process.id, `Batch processed: ${processedCount}/${process.total_files}`, {
          files_in_batch: batch.map(f => f.name),
          percentage
        });
      }

      if (this.activeProcesses.has(process.id)) {
        const finalResult = documentProcessor.aggregateResults(allResults);
        process.results = finalResult;
        process.status = ProcessStatus.COMPLETED;
        process.completed_at = new Date().toISOString();
        process.percentage = 100;
        process.error_message = null;

        database.updateProcess(process.id, {
          status: process.status,
          processed_files: process.total_files,
          percentage: 100,
          completed_at: process.completed_at,
          error_message: null
        });

        database.saveResult({
          process_id: process.id,
          total_words: finalResult.totalWords,
          total_lines: finalResult.totalLines,
          total_characters: finalResult.totalCharacters,
          most_frequent_words: finalResult.mostFrequentWords,
          files_processed: finalResult.filesProcessed,
          summary: finalResult.summary
        });

        await logger.info(process.id, 'Process completed', {
          total_words: finalResult.totalWords,
          total_lines: finalResult.totalLines,
          files_processed: finalResult.filesProcessed.length
        });

        notifyProcessUpdate(process.id);
        this.activeProcesses.delete(process.id);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await logger.error(process.id, 'Process failed', { error: message });

      const active = this.activeProcesses.get(process.id);
      if (active) {
        active.status = ProcessStatus.FAILED;
        active.error_message = message;
        active.completed_at = new Date().toISOString();
      }

      database.updateProcess(process.id, {
        status: ProcessStatus.FAILED,
        completed_at: new Date().toISOString(),
        error_message: message
      });

      notifyProcessUpdate(process.id);
      this.activeProcesses.delete(process.id);
    }
  }

  async pauseProcess(processId) {
    const process = this.activeProcesses.get(processId);
    if (!process) {
      const row = database.getProcess(processId);
      const dbProcess = Process.fromDatabase(row);
      if (!dbProcess) {
        throw new Error(`Process not found: ${processId}`);
      }
      if (!dbProcess.canTransitionTo(ProcessStatus.PAUSED)) {
        throw new Error(`Cannot pause process in ${dbProcess.status} state`);
      }
      throw new Error('Cannot pause: process is not running');
    }

    if (!process.canTransitionTo(ProcessStatus.PAUSED)) {
      throw new Error(`Cannot pause process in ${process.status} state`);
    }

    process.status = ProcessStatus.PAUSED;
    database.updateProcess(processId, { status: ProcessStatus.PAUSED });
    await logger.info(processId, 'Process paused');
    notifyProcessUpdate(processId);

    return process;
  }

  async resumeProcess(processId) {
    const process = this.activeProcesses.get(processId);
    if (process) {
      if (!process.canTransitionTo(ProcessStatus.RUNNING)) {
        throw new Error(`Cannot resume process in ${process.status} state`);
      }
      process.status = ProcessStatus.RUNNING;
      database.updateProcess(processId, { status: ProcessStatus.RUNNING });
      await logger.info(processId, 'Process resumed');
      notifyProcessUpdate(processId);
      return process;
    }

    const row = database.getProcess(processId);
    const dbProcess = Process.fromDatabase(row);
    if (!dbProcess) {
      throw new Error(`Process not found: ${processId}`);
    }

    if (dbProcess.status !== ProcessStatus.PAUSED) {
      throw new Error(`Cannot resume process in ${dbProcess.status} state`);
    }

    return this.startProcess(processId);
  }

  waitForResume(processId) {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const process = this.activeProcesses.get(processId);
        if (!process || process.status !== ProcessStatus.PAUSED) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 500);
    });
  }

  async stopProcess(processId) {
    const process = this.activeProcesses.get(processId);
    if (process) {
      process.status = ProcessStatus.STOPPED;
      this.activeProcesses.delete(processId);
    }

    const row = database.getProcess(processId);
    if (!row) {
      throw new Error(`Process not found: ${processId}`);
    }

    database.updateProcess(processId, { status: ProcessStatus.STOPPED });
    await logger.info(processId, 'Process stopped');
    notifyProcessUpdate(processId);

    return Process.fromDatabase({ ...row, status: ProcessStatus.STOPPED });
  }

  getProcessStatus(processId) {
    const process = this.activeProcesses.get(processId);
    if (process) {
      return process;
    }

    const row = database.getProcess(processId);
    if (!row) {
      throw new Error(`Process not found: ${processId}`);
    }

    return Process.fromDatabase(row);
  }

  listProcesses() {
    const dbProcesses = database.getAllProcesses();
    return dbProcesses.map(row => Process.fromDatabase(row));
  }

  getProcessResults(processId) {
    const result = database.getResult(processId);
    if (!result) {
      const row = database.getProcess(processId);
      if (!row) {
        throw new Error(`Process not found: ${processId}`);
      }
      if (row.status === ProcessStatus.FAILED) {
        const detail = row.error_message ? `: ${row.error_message}` : '';
        throw new Error(`Process failed${detail}`);
      }
      if (row.status !== ProcessStatus.COMPLETED) {
        throw new Error(`Process not completed yet. Current status: ${row.status}`);
      }
      return null;
    }
    return result;
  }

  getProcessLogs(processId, limit = null) {
    const row = database.getProcess(processId);
    if (!row) {
      throw new Error(`Process not found: ${processId}`);
    }
    const rows = database.getLogs(processId, limit);
    return rows.map((r) => ({
      id: r.id,
      level: r.level,
      message: r.message,
      metadata: safeParseMetadata(r.metadata),
      created_at: r.created_at
    }));
  }
}

function safeParseMetadata(raw) {
  if (raw == null || raw === '') return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

module.exports = new ProcessManager();
