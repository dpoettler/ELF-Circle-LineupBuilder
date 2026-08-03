import { initSocket, onLineupUpdate } from './utils/api.js';
import { initDaySelector } from './components/daySelector.js';
import { initStageManager } from './components/stageManager.js';
import { initArtistForm } from './components/artistForm.js';
import { renderTimeline } from './components/timeline.js';
import { initExport } from './components/exportView.js';

// App State
let lineup = null;
let currentDay = 'wednesday';

// Toast system
function initToasts() {
  const container = document.getElementById('toast-container');

  window.addEventListener('toast', (e) => {
    const { message, type } = e.detail;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type || 'info'}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 200);
    }, 3500);
  });
}

// Connection status
function updateConnectionStatus(connected) {
  const statusEl = document.getElementById('connection-status');
  const dot = statusEl.querySelector('.status-dot');
  const text = statusEl.querySelector('.status-text');

  if (connected) {
    dot.className = 'status-dot connected';
    text.textContent = 'Connected';
  } else {
    dot.className = 'status-dot disconnected';
    text.textContent = 'Disconnected';
  }
}

// Initialize the app
function init() {
  initToasts();

  // Initialize Socket.io
  const socket = initSocket();

  socket.on('connect', () => updateConnectionStatus(true));
  socket.on('disconnect', () => updateConnectionStatus(false));

  // Initialize day selector
  const daySelector = initDaySelector((dayKey) => {
    currentDay = dayKey;
    stageManager.setDay(dayKey);
    artistForm.setDay(dayKey);
    renderCurrentDay();
  });
  currentDay = daySelector.getCurrentDay();

  // Initialize stage manager
  const stageManager = initStageManager(() => currentDay);

  // Initialize artist form
  const artistForm = initArtistForm(() => currentDay);

  // Initialize export
  initExport(() => currentDay, () => lineup);

  // Timeline handlers
  const timelineHandlers = {
    onAddArtist: (stageName) => {
      artistForm.open(stageName);
    },
    onEditArtist: (stageName, artist) => {
      artistForm.open(stageName, artist);
    },
    onRemoveStage: (stageName) => {
      stageManager.confirmRemoveStage(stageName);
    },
    onConfirmRemoveArtist: (artistName, callback) => {
      stageManager.confirmRemoveArtist(artistName, callback);
    }
  };

  // Render function
  function renderCurrentDay() {
    if (!lineup) return;
    const dayData = lineup[currentDay];
    renderTimeline(currentDay, dayData, timelineHandlers);
  }

  // Listen for lineup updates
  onLineupUpdate((data) => {
    lineup = data;
    stageManager.update(data);
    artistForm.update(data);
    renderCurrentDay();
  });

  // Set initial day
  stageManager.setDay(currentDay);
  artistForm.setDay(currentDay);
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
