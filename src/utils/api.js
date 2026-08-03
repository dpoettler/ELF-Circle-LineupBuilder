import { io } from 'socket.io-client';

let socket = null;
let lineupUpdateCallback = null;

/**
 * Initialize the Socket.io connection
 */
export function initSocket() {
  socket = io();

  socket.on('connect', () => {
    console.log('Connected to server');
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
  });

  socket.on('lineup:init', (data) => {
    console.log('Received initial lineup');
    if (lineupUpdateCallback) lineupUpdateCallback(data);
  });

  socket.on('lineup:updated', (data) => {
    console.log('Lineup updated');
    if (lineupUpdateCallback) lineupUpdateCallback(data);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
    showToast(error.message || 'An error occurred', 'error');
  });

  return socket;
}

/**
 * Register a callback for lineup updates
 */
export function onLineupUpdate(callback) {
  lineupUpdateCallback = callback;
}

/**
 * Add an artist to a stage on a specific day
 */
export function addArtist(day, stageName, artist) {
  socket.emit('artist:add', { day, stageName, artist });
}

/**
 * Remove an artist from a stage on a specific day
 */
export function removeArtist(day, stageName, artistId) {
  socket.emit('artist:remove', { day, stageName, artistId });
}

/**
 * Update an existing artist
 */
export function updateArtist(day, stageName, artist) {
  socket.emit('artist:update', { day, stageName, artist });
}

/**
 * Add a stage to a specific day
 */
export function addStage(day, stageName) {
  socket.emit('stage:add', { day, stageName });
}

/**
 * Remove a stage from a specific day
 */
export function removeStage(day, stageName) {
  socket.emit('stage:remove', { day, stageName });
}

/**
 * Show a toast notification
 */
function showToast(message, type = 'info') {
  const event = new CustomEvent('toast', { detail: { message, type } });
  window.dispatchEvent(event);
}
