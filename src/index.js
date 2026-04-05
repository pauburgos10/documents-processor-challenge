const http = require('http');
const config = require('./config');
const app = require('./app');
const { attachWebSocketServer } = require('./realtime/socket');

const PORT = config.port;

const server = http.createServer(app);
attachWebSocketServer(server);

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║         Document Processing System - API Server            ║
╠═══════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}                   ║
║  WebSocket: ws://localhost:${PORT} (same origin as UI)        ║
║                                                           ║
║  Endpoints:                                               ║
║  POST /process/start         - Create and start process   ║
║  POST /process/start/:id     - Start PENDING process only ║
║  POST /process/stop/:id      - Stop a process            ║
║  POST /process/pause/:id    - Pause a process           ║
║  POST /process/resume/:id    - Resume a process          ║
║  GET  /process/status/:id   - Get process status        ║
║  GET  /process/list         - List all processes        ║
║  GET  /process/logs/:id      - Activity logs (SQLite)    ║
║  GET  /process/results/:id  - Get analysis results      ║
║  GET  /health               - Health check              ║
║  GET  /openapi.json         - OpenAPI 3 specification    ║
╚═══════════════════════════════════════════════════════════╝
  `);
});
