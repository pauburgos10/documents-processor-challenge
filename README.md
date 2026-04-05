# Document Processing System

A REST API-based document processing system that allows loading, processing, and analyzing text files asynchronously, with a REST API to control and monitor the process.

## Features

- **Async Document Processing** - Real asynchronous processing with batch support
- **Process Control API** - Start, stop, pause, resume processes
- **State Management** - Full state machine with 6 states
- **Text Analysis** - Word count, lines, characters, frequent words, summary
- **Persistence** - SQLite database for state and results
- **Structured Logging** - Activity logs with timestamps

## Architecture

```
src/
├── index.js              # Application entry point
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
| POST | `/process/start` | Create new process |
| POST | `/process/start/:id` | Start existing process |
| POST | `/process/stop/:id` | Stop a process |
| POST | `/process/pause/:id` | Pause a process |
| POST | `/process/resume/:id` | Resume a process |
| GET | `/process/status/:id` | Get process status |
| GET | `/process/list` | List all processes |
| GET | `/process/results/:id` | Get analysis results |
| GET | `/health` | Health check |

See [API_DOCS.md](API_DOCS.md) for detailed documentation.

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

## Project Structure

```
documents-processor-challenge/
├── src/                    # Source code
├── data/                   # Test data & database
├── logs/                   # Application logs
├── tests/                  # Test files
├── ARCHITECTURE.md         # Architecture documentation
├── API_DOCS.md            # API documentation
├── package.json
└── README.md
```

## License

ISC
