const config = require('../config');

function validateStartProcess(req, res, next) {
  const { folder_path, batch_size } = req.body;

  if (!folder_path) {
    return res.status(400).json({
      error: {
        message: 'folder_path is required',
        field: 'folder_path'
      }
    });
  }

  if (typeof folder_path !== 'string') {
    return res.status(400).json({
      error: {
        message: 'folder_path must be a string',
        field: 'folder_path'
      }
    });
  }

  if (batch_size !== undefined && batch_size !== null) {
    let n = batch_size;
    if (typeof n === 'string') {
      const t = n.trim();
      if (t === '' || !/^\d+$/.test(t)) {
        return res.status(400).json({
          error: {
            message: 'batch_size must be a positive integer',
            field: 'batch_size'
          }
        });
      }
      n = Number.parseInt(t, 10);
    }
    if (
      typeof n !== 'number' ||
      !Number.isFinite(n) ||
      !Number.isInteger(n) ||
      n < 1
    ) {
      return res.status(400).json({
        error: {
          message: 'batch_size must be a positive integer',
          field: 'batch_size'
        }
      });
    }
    req.body.batch_size = n;
  }

  next();
}

function validateProcessId(req, res, next) {
  const { process_id } = req.params;

  if (!process_id) {
    return res.status(400).json({
      error: {
        message: 'process_id is required',
        field: 'process_id'
      }
    });
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(process_id)) {
    return res.status(400).json({
      error: {
        message: 'Invalid process_id format',
        field: 'process_id'
      }
    });
  }

  next();
}

module.exports = {
  validateStartProcess,
  validateProcessId
};
