const express = require('express');
const processManager = require('../services/processManager');
const { validateStartProcess, validateProcessId } = require('../middleware/validator');

const router = express.Router();

/** Analysis fields only (matches challenge sample: metrics under `results`). */
function toPublicResultsRow(row) {
  if (!row) return null;
  return {
    total_words: row.total_words,
    total_lines: row.total_lines,
    total_characters: row.total_characters,
    most_frequent_words: row.most_frequent_words,
    files_processed: row.files_processed,
    summary: row.summary ?? null
  };
}

router.post('/start', validateStartProcess, async (req, res, next) => {
  try {
    const { folder_path, batch_size } = req.body;
    const process = await processManager.createAndStartProcess(folder_path, batch_size);
    res.status(201).json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not a directory') || error.message.includes('No supported files')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.post('/start/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const process = await processManager.startProcess(process_id);
    res.json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    if (error.message.includes('Cannot start')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.post('/stop/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const process = await processManager.stopProcess(process_id);
    res.json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.post('/pause/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const process = await processManager.pauseProcess(process_id);
    res.json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    if (error.message.includes('Cannot pause')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.post('/resume/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const process = await processManager.resumeProcess(process_id);
    res.json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    if (error.message.includes('Cannot resume')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.get('/status/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const process = await processManager.getProcessStatus(process_id);
    res.json(process.toJSON());
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.get('/list', async (req, res, next) => {
  try {
    const processes = processManager.listProcesses();
    res.json({
      processes: processes.map(p => p.toJSON()),
      total: processes.length
    });
  } catch (error) {
    next(error);
  }
});

router.get('/logs/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const rawLimit = req.query.limit;
    const limit =
      rawLimit !== undefined && rawLimit !== ''
        ? parseInt(String(rawLimit), 10)
        : null;
    const logs = processManager.getProcessLogs(
      process_id,
      Number.isNaN(limit) ? null : limit
    );
    res.json({
      process_id,
      logs,
      total: logs.length
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    next(error);
  }
});

router.get('/results/:process_id', validateProcessId, async (req, res, next) => {
  try {
    const { process_id } = req.params;
    const row = await processManager.getProcessResults(process_id);
    if (row) {
      res.json({
        process_id,
        results: toPublicResultsRow(row)
      });
    } else {
      res.json({
        process_id,
        results: null,
        message: 'Processing results not yet available'
      });
    }
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: { message: error.message } });
    }
    if (error.message.includes('not completed')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    if (error.message.includes('Process failed')) {
      return res.status(400).json({ error: { message: error.message } });
    }
    next(error);
  }
});

module.exports = router;
