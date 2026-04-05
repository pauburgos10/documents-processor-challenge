const { EventEmitter } = require('events');

/** Lightweight bus so processManager can signal updates without importing the WS layer. */
module.exports = new EventEmitter();
