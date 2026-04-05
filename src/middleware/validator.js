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

  if (batch_size !== undefined) {
    if (typeof batch_size !== 'number' || batch_size < 1) {
      return res.status(400).json({
        error: {
          message: 'batch_size must be a positive number',
          field: 'batch_size'
        }
      });
    }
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
