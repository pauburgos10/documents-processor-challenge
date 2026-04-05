const express = require('express');
const processManager = require('../services/processManager');
const { validateStartProcess, validateProcessId } = require('../middleware/validator');

const router = express.Router();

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
    const results = await processManager.getProcessResults(process_id);
    if (results) {
      res.json({
        process_id,
        ...results
      });
    } else {
      res.json({ process_id, message: 'Processing results not yet available' });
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
