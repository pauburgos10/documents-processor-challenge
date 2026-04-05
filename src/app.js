const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./api/routes');
const errorHandler = require('./middleware/errorHandler');
const openapiSpec = require('../docs/openapi.json');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/openapi.json', (req, res) => {
  res.json(openapiSpec);
});

app.use('/process', routes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.use((req, res) => {
  res.status(404).json({ error: { message: 'Endpoint not found' } });
});

app.use(errorHandler);

module.exports = app;
