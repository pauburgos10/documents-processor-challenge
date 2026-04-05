const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./api/routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.use('/process', routes);

app.use((req, res) => {
  res.status(404).json({ error: { message: 'Endpoint not found' } });
});

app.use(errorHandler);

const PORT = config.port;

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║         Document Processing System - API Server            ║
╠═══════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}                   ║
║                                                           ║
║  Endpoints:                                               ║
║  POST /process/start         - Create & start process     ║
║  POST /process/start/:id     - Start existing process    ║
║  POST /process/stop/:id      - Stop a process            ║
║  POST /process/pause/:id    - Pause a process           ║
║  POST /process/resume/:id    - Resume a process          ║
║  GET  /process/status/:id   - Get process status        ║
║  GET  /process/list         - List all processes        ║
║  GET  /process/results/:id  - Get analysis results      ║
║  GET  /health               - Health check              ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
