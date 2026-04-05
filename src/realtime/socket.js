const WebSocket = require('ws');
const processEvents = require('./processEvents');
const processManager = require('../services/processManager');

function attachWebSocketServer(httpServer) {
  const wss = new WebSocket.Server({ server: httpServer });

  wss.on('connection', (ws) => {
    ws.subscriptions = new Set();
    ws.subscribeAll = false;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.action === 'subscribe_all') {
          ws.subscribeAll = true;
        }
        if (msg.action === 'subscribe' && msg.process_id) {
          ws.subscriptions.add(msg.process_id);
        }
        if (msg.action === 'unsubscribe' && msg.process_id) {
          ws.subscriptions.delete(msg.process_id);
        }
      } catch {
        // ignore malformed client messages
      }
    });

    ws.send(
      JSON.stringify({
        type: 'connected',
        message: 'Send {"action":"subscribe_all"} or {"action":"subscribe","process_id":"<uuid>"}'
      })
    );
  });

  function broadcastProcess(processId) {
    let payload;
    try {
      const proc = processManager.getProcessStatus(processId);
      payload = proc.toJSON();
    } catch {
      return;
    }

    const message = JSON.stringify({
      type: 'process_update',
      process_id: processId,
      data: payload
    });

    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      if (client.subscribeAll || client.subscriptions.has(processId)) {
        client.send(message);
      }
    });
  }

  processEvents.on('process:update', broadcastProcess);

  return wss;
}

module.exports = { attachWebSocketServer };
