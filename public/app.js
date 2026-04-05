const API_BASE = window.location.origin;
let selectedProcessId = null;
let pollingInterval = null;

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', () => {
  init();
});

function init() {
  setupEventListeners();
  checkServerStatus();
  loadProcesses();
  startPollingFallback();
  connectWebSocket();
}

function setupEventListeners() {
  document.getElementById('createForm').addEventListener('submit', handleCreateProcess);
  document.getElementById('refreshBtn').addEventListener('click', loadProcesses);
}

function startPollingFallback() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
  }
  pollingInterval = setInterval(() => {
    checkServerStatus();
    loadProcesses();
    if (selectedProcessId) {
      loadProcessDetails(selectedProcessId);
    }
  }, 2000);
}

function connectWebSocket() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(`${proto}//${window.location.host}`);

  socket.addEventListener('open', () => {
    socket.send(JSON.stringify({ action: 'subscribe_all' }));
    if (pollingInterval) {
      clearInterval(pollingInterval);
    }
    pollingInterval = setInterval(() => checkServerStatus(), 15000);
    loadProcesses();
  });

  socket.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'process_update' && msg.data) {
        loadProcesses();
        if (selectedProcessId === msg.data.process_id) {
          renderProcessDetails(msg.data);
          if (msg.data.status === 'COMPLETED') {
            loadProcessResults(selectedProcessId);
          }
        }
      }
    } catch (e) {
      console.error('WebSocket message error', e);
    }
  });

  socket.addEventListener('close', () => {
    startPollingFallback();
    setTimeout(connectWebSocket, 2500);
  });
}

async function checkServerStatus() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    if (response.ok) {
      updateServerStatus(true);
    } else {
      updateServerStatus(false);
    }
  } catch {
    updateServerStatus(false);
  }
}

function updateServerStatus(online) {
  const indicator = document.getElementById('serverIndicator');
  const status = document.getElementById('serverStatus');
  
  if (online) {
    indicator.className = 'indicator online';
    status.textContent = 'Server Online';
  } else {
    indicator.className = 'indicator offline';
    status.textContent = 'Server Offline';
  }
}

async function handleCreateProcess(e) {
  e.preventDefault();
  
  const folderPath = document.getElementById('folderPath').value;
  const batchSize = parseInt(document.getElementById('batchSize').value);
  
  try {
    const response = await fetch(`${API_BASE}/process/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder_path: folderPath, batch_size: batchSize })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to start process');
    }
    
    showNotification('Process started.', 'success');
    loadProcesses();
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

async function startProcess(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/start/${processId}`, {
      method: 'POST'
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error?.message || 'Failed to start process');
    }
    
    showNotification('Processing started!', 'info');
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

async function loadProcesses() {
  try {
    const response = await fetch(`${API_BASE}/process/list`);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to load processes');
    }
    
    renderProcessList(data.processes);
    updateServerStatus(true);
  } catch (error) {
    updateServerStatus(false);
    console.error('Failed to load processes:', error);
  }
}

function renderProcessList(processes) {
  const container = document.getElementById('processList');
  
  if (!processes || processes.length === 0) {
    container.innerHTML = '<p class="empty-state">No processes yet. Create one above.</p>';
    return;
  }
  
  container.innerHTML = processes.map(process => {
    const isSelected = selectedProcessId === process.process_id;
    return `
      <div class="process-item ${isSelected ? 'active' : ''}" onclick="selectProcess('${process.process_id}')">
        <div class="process-info">
          <h3>Process ${process.process_id.substring(0, 8)}...</h3>
          <p>Files: ${process.progress.processed_files}/${process.progress.total_files}</p>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${process.progress.percentage}%"></div>
          </div>
        </div>
        <span class="status-badge status-${process.status}">${process.status}</span>
      </div>
    `;
  }).join('');
}

function selectProcess(processId) {
  selectedProcessId = processId;
  loadProcesses();
  loadProcessDetails(processId);
}

async function loadProcessDetails(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/status/${processId}`);
    const process = await response.json();
    
    if (!response.ok) {
      throw new Error(process.error?.message || 'Failed to load process details');
    }
    
    renderProcessDetails(process);
    
    if (process.status === 'COMPLETED') {
      loadProcessResults(processId);
    }
  } catch (error) {
    console.error('Failed to load process details:', error);
  }
}

function renderProcessDetails(process) {
  const section = document.getElementById('processDetailsSection');
  const container = document.getElementById('processDetails');
  
  section.style.display = 'block';
  
  container.innerHTML = `
    <div class="detail-row">
      <span class="detail-label">Process ID</span>
      <span class="detail-value">${process.process_id}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Status</span>
      <span class="detail-value"><span class="status-badge status-${process.status}">${process.status}</span></span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Progress</span>
      <span class="detail-value">${process.progress.percentage}% (${process.progress.processed_files}/${process.progress.total_files} files)</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Started At</span>
      <span class="detail-value">${process.started_at ? new Date(process.started_at).toLocaleString() : 'Not started'}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Completed At</span>
      <span class="detail-value">${process.completed_at ? new Date(process.completed_at).toLocaleString() : 'In progress'}</span>
    </div>
    ${
      process.error_message
        ? `<div class="detail-row">
      <span class="detail-label">Error</span>
      <span class="detail-value" style="color: var(--danger, #c0392b);">${escapeHtml(process.error_message)}</span>
    </div>`
        : ''
    }
    <div class="action-buttons">
      ${renderActionButtons(process)}
    </div>
  `;
}

function renderActionButtons(process) {
  let buttons = '';
  
  if (process.status === 'RUNNING') {
    buttons += `<button class="btn btn-secondary btn-sm" onclick="pauseProcess('${process.process_id}')">Pause</button>`;
    buttons += `<button class="btn btn-danger btn-sm" onclick="stopProcess('${process.process_id}')">Stop</button>`;
  } else if (process.status === 'PAUSED') {
    buttons += `<button class="btn btn-primary btn-sm" onclick="resumeProcess('${process.process_id}')">Resume</button>`;
    buttons += `<button class="btn btn-danger btn-sm" onclick="stopProcess('${process.process_id}')">Stop</button>`;
  } else if (process.status === 'PENDING') {
    buttons += `<button class="btn btn-primary btn-sm" onclick="startProcess('${process.process_id}')">Start</button>`;
    buttons += `<button class="btn btn-danger btn-sm" onclick="stopProcess('${process.process_id}')">Stop</button>`;
  }
  
  return buttons;
}

async function loadProcessResults(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/results/${processId}`);
    const payload = await response.json();
    
    if (!response.ok) {
      throw new Error(payload.error?.message || 'Failed to load results');
    }
    
    const stats = payload.results;
    if (!stats) {
      return;
    }
    renderProcessResults(stats);
  } catch (error) {
    console.error('Failed to load results:', error);
  }
}

function renderProcessResults(results) {
  const container = document.getElementById('processResults');
  const section = document.getElementById('processDetailsSection');
  
  section.style.display = 'block';
  container.style.display = 'block';
  
  container.innerHTML = `
    <h3>Analysis Results</h3>
    <div class="stat-grid">
      <div class="stat-item">
        <div class="stat-value">${results.total_words?.toLocaleString() || 0}</div>
        <div class="stat-label">Total Words</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${results.total_lines?.toLocaleString() || 0}</div>
        <div class="stat-label">Total Lines</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${results.total_characters?.toLocaleString() || 0}</div>
        <div class="stat-label">Characters</div>
      </div>
    </div>
    
    <h4>Most Frequent Words</h4>
    <div class="word-list">
      ${(results.most_frequent_words || []).map(word => 
        `<span class="word-tag">${word}</span>`
      ).join('')}
    </div>
    
    <h4 style="margin-top: 1rem;">Files Processed (${(results.files_processed || []).length})</h4>
    <ul class="files-list">
      ${(results.files_processed || []).map(file => 
        `<li>${file}</li>`
      ).join('')}
    </ul>
    
    ${results.summary ? `
      <h4 style="margin-top: 1rem;">Summary</h4>
      <p style="font-size: 0.875rem; color: var(--gray-700); margin-top: 0.5rem;">${truncateText(results.summary, 500)}</p>
    ` : ''}
  `;
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

async function pauseProcess(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/pause/${processId}`, { method: 'POST' });
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to pause process');
    }
    
    showNotification('Process paused', 'info');
    loadProcesses();
    loadProcessDetails(processId);
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

async function resumeProcess(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/resume/${processId}`, { method: 'POST' });
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to resume process');
    }
    
    showNotification('Process resumed', 'info');
    loadProcesses();
    loadProcessDetails(processId);
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

async function stopProcess(processId) {
  try {
    const response = await fetch(`${API_BASE}/process/stop/${processId}`, { method: 'POST' });
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to stop process');
    }
    
    showNotification('Process stopped', 'info');
    loadProcesses();
    loadProcessDetails(processId);
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

function showNotification(message, type = 'info') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;
  
  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
}
