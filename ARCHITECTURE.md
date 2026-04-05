# Document Processing System - Architecture

## Overview

A REST API-based document processing system that allows loading, processing, and analyzing text files asynchronously with real-time state management.

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                     Presentation Layer                        │
│                    (Express Routes)                          │
│  POST /process/start  |  POST /process/stop/:id             │
│  GET  /process/status/:id  |  GET /process/list             │
│  GET  /process/logs/:id    |  GET  /process/results/:id      │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│  WebSocket (ws) ─ processEvents bus ◄── ProcessManager      │
│                      Service Layer                           │
│  ┌─────────────────┐  ┌─────────────────────────────────┐  │
│  │ ProcessManager   │  │ DocumentProcessor              │  │
│  │ - State machine  │  │ - File loading                 │  │
│  │ - Process CRUD   │  │ - Batch processing            │  │
│  │ - Thread pool    │  │ - Statistics extraction        │  │
│  └─────────────────┘  └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                       Data Layer                             │
│  ┌─────────────────┐  ┌─────────────────────────────────┐  │
│  │ DatabaseService │  │ FileSystemService               │  │
│  │ (SQLite)        │  │ - Read text files               │  │
│  │ - Persistence   │  │ - Batch loading                │  │
│  └─────────────────┘  └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Module Structure

```
src/
├── index.js              # Server listen bootstrap
├── app.js                # Express application factory export
├── config.js             # Configuration
├── api/
│   └── routes.js         # Express routes
├── models/
│   ├── process.js        # Process entity
│   └── result.js         # Analysis result entity
├── services/
│   ├── database.js       # SQLite service
│   ├── processManager.js # Process orchestration
│   ├── documentProcessor.js # Document analysis
│   └── fileService.js    # File operations
├── middleware/
│   ├── errorHandler.js   # Error handling
│   └── validator.js      # Input validation
└── utils/
    ├── logger.js         # Logging utility
    └── statistics.js    # Text analysis helpers
```

## State Machine

```
PENDING ──► RUNNING ──► COMPLETED
    │          │
    ▼          ▼
  FAILED    PAUSED ──► RUNNING
    │          │
    └────► STOPPED ◄──┘
```

## Concurrency Model

- **Worker Threads**: Process files in parallel using Node.js worker_threads
- **Async/Await**: Non-blocking I/O for file operations
- **Process Queue**: Manage multiple concurrent processes
- **State Synchronization**: Thread-safe state updates via mutex-like patterns

## Data Models

### Process
- `id`: UUID string
- `status`: PENDING | RUNNING | PAUSED | COMPLETED | FAILED | STOPPED
- `progress`: { total_files, processed_files, percentage }
- `started_at`: ISO timestamp
- `completed_at`: ISO timestamp
- `estimated_completion`: ISO timestamp
- `config`: { batch_size, folder_path }

### Result
- `process_id`: UUID string
- `total_words`: number
- `total_lines`: number
- `total_characters`: number
- `most_frequent_words`: string[]
- `files_processed`: string[]
- `summary`: string
