import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*'
  }
});

const PORT = process.env.PORT || 3000;
const DATA_DIR = join(__dirname, 'data');
const DATA_FILE = join(DATA_DIR, 'lineup.json');

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

// Default lineup structure
const DAYS = ['wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function createEmptyLineup() {
  const lineup = {};
  for (const day of DAYS) {
    lineup[day] = { stages: [] };
  }
  return lineup;
}

// Load lineup from file
function loadLineup() {
  try {
    if (existsSync(DATA_FILE)) {
      const data = readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading lineup:', err.message);
  }
  return createEmptyLineup();
}

// Save lineup to file
function saveLineup(lineup) {
  try {
    writeFileSync(DATA_FILE, JSON.stringify(lineup, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving lineup:', err.message);
  }
}

// Current lineup state (in memory, synced to file)
let lineup = loadLineup();

// Generate a simple unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// Parse time "HH:MM" to minutes (festival-aware: 00:00-03:59 = next day)
function parseFestivalTime(str) {
  const [h, m] = str.split(':').map(Number);
  const minutes = h * 60 + m;
  if (h < 4) return minutes + 24 * 60;
  return minutes;
}

// Check for overlap on a stage (festival-aware)
function hasOverlap(artists, newStart, newEnd, excludeId = null) {
  const newStartMin = parseFestivalTime(newStart);
  const newEndMin = parseFestivalTime(newEnd);

  for (const artist of artists) {
    if (excludeId && artist.id === excludeId) continue;
    const existStart = parseFestivalTime(artist.start);
    const existEnd = parseFestivalTime(artist.end);
    if (newStartMin < existEnd && newEndMin > existStart) {
      return true;
    }
  }
  return false;
}

// Serve static files from dist/ (production build)
app.use(express.static(join(__dirname, 'dist')));

// API endpoint to download lineup.json directly
app.get('/api/lineup', (req, res) => {
  res.json(lineup);
});

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Send current lineup to newly connected client
  socket.emit('lineup:init', lineup);

  // Add artist
  socket.on('artist:add', ({ day, stageName, artist }) => {
    if (!lineup[day]) {
      socket.emit('error', { message: `Invalid day: ${day}` });
      return;
    }

    const stage = lineup[day].stages.find(s => s.name === stageName);
    if (!stage) {
      socket.emit('error', { message: `Stage "${stageName}" not found on ${day}` });
      return;
    }

    // Check overlap
    if (hasOverlap(stage.artists, artist.start, artist.end)) {
      socket.emit('error', { message: `Time overlap on ${stageName}: ${artist.start}-${artist.end}` });
      return;
    }

    // Add artist with generated ID
    const newArtist = {
      id: generateId(),
      name: artist.name,
      start: artist.start,
      end: artist.end,
      imageUrl: artist.imageUrl || ''
    };
    stage.artists.push(newArtist);

    // Sort artists by start time
    stage.artists.sort((a, b) => parseFestivalTime(a.start) - parseFestivalTime(b.start));

    saveLineup(lineup);
    io.emit('lineup:updated', lineup);
  });

  // Remove artist
  socket.on('artist:remove', ({ day, stageName, artistId }) => {
    if (!lineup[day]) return;

    const stage = lineup[day].stages.find(s => s.name === stageName);
    if (!stage) return;

    stage.artists = stage.artists.filter(a => a.id !== artistId);

    saveLineup(lineup);
    io.emit('lineup:updated', lineup);
  });

  // Update artist
  socket.on('artist:update', ({ day, stageName, artist }) => {
    if (!lineup[day]) return;

    const stage = lineup[day].stages.find(s => s.name === stageName);
    if (!stage) return;

    // Check overlap (excluding the artist being updated)
    if (hasOverlap(stage.artists, artist.start, artist.end, artist.id)) {
      socket.emit('error', { message: `Time overlap on ${stageName}: ${artist.start}-${artist.end}` });
      return;
    }

    const idx = stage.artists.findIndex(a => a.id === artist.id);
    if (idx === -1) return;

    stage.artists[idx] = { ...stage.artists[idx], ...artist };

    // Sort artists by start time
    stage.artists.sort((a, b) => parseFestivalTime(a.start) - parseFestivalTime(b.start));

    saveLineup(lineup);
    io.emit('lineup:updated', lineup);
  });

  // Add stage
  socket.on('stage:add', ({ day, stageName }) => {
    if (!lineup[day]) {
      socket.emit('error', { message: `Invalid day: ${day}` });
      return;
    }

    // Check if stage already exists on this day
    if (lineup[day].stages.find(s => s.name === stageName)) {
      socket.emit('error', { message: `Stage "${stageName}" already exists on ${day}` });
      return;
    }

    lineup[day].stages.push({ name: stageName, artists: [] });

    saveLineup(lineup);
    io.emit('lineup:updated', lineup);
  });

  // Remove stage
  socket.on('stage:remove', ({ day, stageName }) => {
    if (!lineup[day]) return;

    lineup[day].stages = lineup[day].stages.filter(s => s.name !== stageName);

    saveLineup(lineup);
    io.emit('lineup:updated', lineup);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`running on http://0.0.0.0:${PORT}`);
});
