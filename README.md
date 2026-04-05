# Document Processing System

A REST API-based document processing system that allows loading, processing, and analyzing text files asynchronously, with a REST API to control and monitor the process.

## Features

- **Async Document Processing** - Real asynchronous processing with batch support
- **Process Control API** - Start, stop, pause, resume processes
- **Web UI Dashboard** - Live updates via WebSocket (`subscribe_all`), with HTTP polling fallback if the socket drops
- **Postman collection** - [postman/Document-Processor-API.postman_collection.json](postman/Document-Processor-API.postman_collection.json) for manual API runs
- **State Management** - Full state machine with 6 states
- **Text Analysis** - Word count, lines, characters, frequent words, summary
- **Persistence** - SQLite database for state and results
- **Activity logs** - Console, log file (`LOG_PATH`), and SQLite `logs` table (`process_id`, `level`, `message`, `metadata`)

## Architecture

```
src/
├── index.js              # HTTP server bootstrap (listen)
├── app.js                # Express app (no listen; used by tests)
├── config.js             # Configuration
├── api/routes.js         # Express routes
├── models/
│   └── process.js        # Process entity & state machine
├── services/
│   ├── database.js       # SQLite persistence
│   ├── processManager.js # Process orchestration
│   ├── documentProcessor.js # Text analysis
│   └── fileService.js    # File operations
├── middleware/
│   ├── errorHandler.js   # Error handling
│   └── validator.js      # Input validation
├── realtime/
│   ├── processEvents.js  # In-process event bus for WS broadcasts
│   └── socket.js         # WebSocket server (attached in index.js)
└── utils/
    ├── logger.js         # Logging utility
    └── statistics.js    # Text analysis helpers
```

## Prerequisites

- Node.js 18+
- npm

## Installation

```bash
# Install dependencies
npm install

# Run tests
npm test
```

## Usage

```bash
# Start the server
npm start

# Development mode (with auto-reload)
npm run dev
```

Server runs on `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/process/start` | Create process and start processing |
| POST | `/process/start/:id` | Start a **PENDING** process only |
| POST | `/process/stop/:id` | Stop a process |
| POST | `/process/pause/:id` | Pause a process |
| POST | `/process/resume/:id` | Resume a process |
| GET | `/process/status/:id` | Get process status |
| GET | `/process/list` | List all processes |
| GET | `/process/logs/:id` | Activity logs (optional `?limit=`) |
| GET | `/process/results/:id` | Get analysis results |
| GET | `/health` | Health check |
| GET | `/openapi.json` | OpenAPI 3.0 document |

See [API_DOCS.md](API_DOCS.md) for detailed documentation. Machine-readable spec: **`GET /openapi.json`** ([docs/openapi.json](docs/openapi.json)).

Take-home **AI transparency**: [AI_USAGE.md](AI_USAGE.md) (complete the prompt log before submit).

Import the Postman collection from `postman/Document-Processor-API.postman_collection.json` (set `baseUrl` and copy `process_id` from start/list responses).

## Example

```bash
# Start server
npm start

# Create and start a process
curl -X POST http://localhost:3000/process/start \
  -H "Content-Type: application/json" \
  -d '{"folder_path": "./data", "batch_size": 5}'

# Check status
curl http://localhost:3000/process/status/{process_id}

# Get results when complete
curl http://localhost:3000/process/results/{process_id}
```

## Configuration

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| DATA_FOLDER | ./data | Default data folder |
| DB_PATH | ./data/processes.db | SQLite database path |
| LOG_PATH | ./logs/app.log | Log file path |
| BATCH_SIZE | 5 | Default batch size |

## Test Data

The `data/` folder contains 10 sample documents for testing:

- document_01_architecture.txt - Software architecture
- document_02_async_programming.txt - JavaScript async patterns
- document_03_web_development.txt - Web evolution
- document_04_database_design.txt - Database fundamentals
- document_05_testing.txt - Testing strategies
- document_06_cloud_computing.txt - Cloud infrastructure
- document_07_api_design.txt - REST API guidelines
- document_08_code_review.txt - Code review practices
- document_09_performance.txt - Performance optimization
- document_10_security.txt - Web security

## Process States

```
PENDING ──► RUNNING ──► COMPLETED
    │          │
    ▼          ▼
  FAILED    PAUSED ──► RUNNING
    │          │
    └────► STOPPED ◄──┘
```

## Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- tests/statistics.test.js

# Watch mode
npm run test:watch
```

## Key Technical Decisions

1. **Express.js** - Chosen for simplicity and widespread adoption
2. **SQLite (better-sqlite3)** - Lightweight, embedded database for process persistence
3. **Async/Await** - Clean handling of asynchronous file operations
4. **State Machine** - Explicit state transitions prevent invalid operations
5. **Batch Processing** - Configurable batch size for resource management
6. **`app.js` vs `index.js`** - The Express instance lives in `app.js` without calling `listen()`, so integration tests can `require('./app')` and use Supertest without binding a port or leaking an HTTP server.

## Project Structure

```
documents-processor-challenge/
├── src/                    # Source code
├── docs/                   # openapi.json (served at GET /openapi.json)
├── postman/                # Postman collection
├── public/                 # Web UI assets (HTML, CSS, JS)
├── data/                   # Test data & database
├── logs/                   # Application logs
├── tests/                  # Test files
├── docker-compose.yml       # Docker Compose configuration
├── Dockerfile               # Docker image definition
├── ARCHITECTURE.md          # Architecture documentation
├── API_DOCS.md             # API documentation
├── package.json
└── README.md
```

## Web UI

A web-based dashboard is available at `http://localhost:3000`. It opens a WebSocket to the same host for push updates (with polling fallback if disconnected):

- Create and start new processing jobs
- Monitor process status in real-time
- View detailed results and statistics
- Start, pause, resume, and stop processes
- Auto-refresh every 2 seconds

## Docker

### Using Docker Compose (Recommended)

```bash
# Build and start the container
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the container
docker-compose down
```

### Using Docker Directly

```bash
# Build the image
docker build -t document-processor .

# Run the container
docker run -p 3000:3000 \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/logs:/app/logs \
  document-processor
```

### Accessing the API

The API will be available at `http://localhost:3000`

```bash
# Create and start a process
curl -X POST http://localhost:3000/process/start \
  -H "Content-Type: application/json" \
  -d '{"folder_path": "./data", "batch_size": 5}'
```

## License

ISC

---

_AI tool usage declared in [AI_USAGE.md](AI_USAGE.md)_
