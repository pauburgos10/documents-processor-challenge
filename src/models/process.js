const { v4: uuidv4 } = require('uuid');

const ProcessStatus = {
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  STOPPED: 'STOPPED'
};

class Process {
  constructor({ folder_path, batch_size = 5 }) {
    this.id = uuidv4();
    this.status = ProcessStatus.PENDING;
    this.total_files = 0;
    this.processed_files = 0;
    this.percentage = 0;
    this.folder_path = folder_path;
    this.batch_size = batch_size;
    this.started_at = null;
    this.completed_at = null;
    this.estimated_completion = null;
    this.created_at = new Date().toISOString();
    this.results = null;
    this.error_message = null;
  }

  toJSON() {
    const body = {
      process_id: this.id,
      status: this.status,
      progress: {
        total_files: this.total_files,
        processed_files: this.processed_files,
        percentage: this.percentage
      },
      started_at: this.started_at,
      completed_at: this.completed_at,
      estimated_completion: this.estimated_completion,
      results: this.results
    };
    if (this.error_message) {
      body.error_message = this.error_message;
    }
    return body;
  }

  static fromDatabase(row) {
    if (!row) return null;
    const process = new Process({});
    process.id = row.id;
    process.status = row.status;
    process.total_files = row.total_files;
    process.processed_files = row.processed_files;
    process.percentage = row.percentage;
    process.folder_path = row.folder_path;
    process.batch_size = row.batch_size;
    process.started_at = row.started_at;
    process.completed_at = row.completed_at;
    process.estimated_completion = row.estimated_completion;
    process.created_at = row.created_at;
    process.error_message = row.error_message || null;
    return process;
  }

  canTransitionTo(newStatus) {
    const transitions = {
      [ProcessStatus.PENDING]: [ProcessStatus.RUNNING, ProcessStatus.STOPPED],
      [ProcessStatus.RUNNING]: [ProcessStatus.PAUSED, ProcessStatus.COMPLETED, ProcessStatus.FAILED, ProcessStatus.STOPPED],
      [ProcessStatus.PAUSED]: [ProcessStatus.RUNNING, ProcessStatus.STOPPED],
      [ProcessStatus.COMPLETED]: [],
      [ProcessStatus.FAILED]: [],
      [ProcessStatus.STOPPED]: []
    };
    return transitions[this.status]?.includes(newStatus) || false;
  }
}

module.exports = { Process, ProcessStatus };
