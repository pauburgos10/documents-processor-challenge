# API Documentation

## Document Processing System API

Base URL: `http://localhost:3000`

OpenAPI 3 JSON: **`GET /openapi.json`** (source file: `docs/openapi.json`).

---

## Real-time updates (WebSocket)

Connect to **`ws://localhost:3000`** (or `wss://` when the app is served over HTTPS). The socket uses the **same port** as the HTTP API.

After connecting, send JSON commands:

| Message | Description |
|---------|-------------|
| `{"action":"subscribe_all"}` | Receive `process_update` for every process change |
| `{"action":"subscribe","process_id":"<uuid>"}` | Receive updates only for that process |
| `{"action":"unsubscribe","process_id":"<uuid>"}` | Stop filtering for that id (still receive if `subscribe_all` is set) |

**Server → client** payload example:

```json
{
  "type": "process_update",
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "process_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "RUNNING",
    "progress": { "total_files": 10, "processed_files": 3, "percentage": 30 },
    "started_at": "2024-01-15T10:30:00.000Z",
    "completed_at": null,
    "estimated_completion": "2024-01-15T10:35:00.000Z",
    "results": null
  }
}
```

On connect, the server sends a short `connected` message with usage hints.

---

## Endpoints

### Health Check

**GET** `/health`

Check if the server is running.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

### Start process (create + run)

**POST** `/process/start`

Creates a new process and **starts processing immediately** in one request.

**Request Body:**
```json
{
  "folder_path": "./data",
  "batch_size": 5
}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| folder_path | string | Yes | - | Path to folder containing text files |
| batch_size | number or string | No | 5 | Files per batch; string must be digits only (e.g. `"5"`), coerced to integer |

**Response (201 Created):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "RUNNING",
  "progress": {
    "total_files": 10,
    "processed_files": 0,
    "percentage": 0
  },
  "started_at": "2024-01-15T10:30:00.000Z",
  "completed_at": null,
  "estimated_completion": "2024-01-15T10:35:00.000Z",
  "results": null
}
```

**Error Responses:**
- `400 Bad Request` - Invalid folder path or batch_size

---

### Start a pending process

**POST** `/process/start/:process_id`

Starts a process that is still in **PENDING** (for example created programmatically). Not needed after `POST /process/start`, which already runs the job.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "RUNNING",
  "progress": {
    "total_files": 10,
    "processed_files": 0,
    "percentage": 0
  },
  "started_at": "2024-01-15T10:30:00.000Z",
  "completed_at": null,
  "estimated_completion": "2024-01-15T10:35:00.000Z",
  "results": null
}
```

**Error Responses:**
- `400 Bad Request` - Process cannot be started in current state
- `404 Not Found` - Process not found

---

### Stop Process

**POST** `/process/stop/:process_id`

Stop a running or paused process.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "STOPPED",
  "progress": {
    "total_files": 10,
    "processed_files": 5,
    "percentage": 50
  },
  ...
}
```

**Error Responses:**
- `404 Not Found` - Process not found

---

### Pause Process

**POST** `/process/pause/:process_id`

Pause a running process.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "PAUSED",
  ...
}
```

**Error Responses:**
- `400 Bad Request` - Process cannot be paused in current state
- `404 Not Found` - Process not found

---

### Resume Process

**POST** `/process/resume/:process_id`

Resume a paused process.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "RUNNING",
  ...
}
```

**Error Responses:**
- `400 Bad Request` - Process cannot be resumed in current state
- `404 Not Found` - Process not found

---

### Get Process Status

**GET** `/process/status/:process_id`

Get the current status of a process.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "RUNNING",
  "progress": {
    "total_files": 10,
    "processed_files": 3,
    "percentage": 30
  },
  "started_at": "2024-01-15T10:30:00.000Z",
  "completed_at": null,
  "estimated_completion": "2024-01-15T10:35:00.000Z",
  "results": null
}
```

When `status` is `FAILED`, responses may include `error_message` (string) describing the failure.

**Error Responses:**
- `404 Not Found` - Process not found

---

### List Processes

**GET** `/process/list`

List all processes.

**Response (200 OK):**
```json
{
  "processes": [
    {
      "process_id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "COMPLETED",
      "progress": {
        "total_files": 10,
        "processed_files": 10,
        "percentage": 100
      },
      ...
    }
  ],
  "total": 1
}
```

---

### Get Process Results

**GET** `/process/results/:process_id`

Get the analysis results of a completed process.

**Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Response (200 OK)** — analysis metrics are nested under **`results`** (aligned with the challenge sample status object):

```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "results": {
    "total_words": 5513,
    "total_lines": 114,
    "total_characters": 41418,
    "most_frequent_words": [
      "code",
      "applications",
      "data",
      "tests",
      "developers"
    ],
    "files_processed": [
      "document_01.txt",
      "document_02.txt"
    ],
    "summary": "The Art of Software Architecture: Building Scalable Systems..."
  }
}
```

While the process is still running or results are not persisted yet, you may receive:

```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "results": null,
  "message": "Processing results not yet available"
}
```

**Error Responses:**
- `400 Bad Request` - Process not yet completed, or process ended in `FAILED` (message includes the failure reason when available)
- `404 Not Found` - Process not found

---

### Get process activity logs

**GET** `/process/logs/:process_id`

Returns persisted activity log entries for the process (newest first), from the SQLite `logs` table.

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| process_id | string (UUID) | The process ID |

**Query parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| limit | number | Optional. Max rows to return (1–500). Omit to return all entries for the process. |

**Response (200 OK):**
```json
{
  "process_id": "550e8400-e29b-41d4-a716-446655440000",
  "total": 3,
  "logs": [
    {
      "id": 12,
      "level": "INFO",
      "message": "Process completed",
      "metadata": {
        "total_words": 5513,
        "total_lines": 114,
        "files_processed": 10
      },
      "created_at": "2024-01-15 10:32:01"
    },
    {
      "id": 11,
      "level": "INFO",
      "message": "Batch processed: 10/10",
      "metadata": { "percentage": 100 },
      "created_at": "2024-01-15 10:32:00"
    }
  ]
}
```

**Error Responses:**
- `404 Not Found` - Process not found
- `400 Bad Request` - Invalid `process_id` format (UUID validation middleware)

---

## Process States

| State | Description |
|-------|-------------|
| `PENDING` | Process created but not started |
| `RUNNING` | Processing in progress |
| `PAUSED` | Processing temporarily paused |
| `COMPLETED` | Processing finished successfully |
| `FAILED` | Processing terminated with errors |
| `STOPPED` | Process manually stopped |

---

## State Transitions

```
PENDING ──► RUNNING ──► COMPLETED
    │          │
    ▼          ▼
  FAILED    PAUSED ──► RUNNING
    │          │
    └────► STOPPED ◄──┘
```

---

## Example Usage

### cURL

```bash
# Create and start a process
curl -X POST http://localhost:3000/process/start \
  -H "Content-Type: application/json" \
  -d '{"folder_path": "./data", "batch_size": 5}'

# Check status
curl http://localhost:3000/process/status/{process_id}

# Activity logs (newest first; optional ?limit=50)
curl http://localhost:3000/process/logs/{process_id}

# Get results
curl http://localhost:3000/process/results/{process_id}
```

### JavaScript (fetch)

```javascript
// Create process
const response = await fetch('http://localhost:3000/process/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ folder_path: './data', batch_size: 5 })
});
const { process_id } = await response.json();

// Check status
const status = await fetch(`http://localhost:3000/process/status/${process_id}`);
const data = await status.json();
```

---

## Error Response Format

All error responses follow this format:

```json
{
  "error": {
    "message": "Error description",
    "field": "optional_field_name"
  }
}
```
