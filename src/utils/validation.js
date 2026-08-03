/**
 * Parse a time string "HH:MM" to minutes since midnight
 */
export function parseTime(str) {
  const [h, m] = str.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Parse a time string for festival context.
 * Festival day runs 10:00-03:00. Times 00:00-03:59 are treated as next-day
 * (i.e. 00:00 = 1440, 01:00 = 1500, etc.)
 */
export function parseFestivalTime(str) {
  const [h, m] = str.split(':').map(Number);
  const minutes = h * 60 + m;
  // Times before 04:00 are "next day" in festival context
  if (h < 4) {
    return minutes + 24 * 60; // add 24 hours
  }
  return minutes;
}

/**
 * Format minutes to "HH:MM". Handles values >= 1440 (wraps around midnight).
 */
export function formatTime(minutes) {
  const wrapped = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Check if a time range is valid for a festival day (10:00-03:00).
 * Uses festival time parsing so 23:00-01:00 is valid.
 */
export function isValidTimeRange(start, end) {
  const s = parseFestivalTime(start);
  const e = parseFestivalTime(end);
  return s < e;
}

/**
 * Check if a new artist's time overlaps with existing artists on the same stage.
 * Returns true if there IS an overlap.
 * Uses festival time parsing for overnight support.
 */
export function hasOverlap(existingArtists, newStart, newEnd, excludeId = null) {
  const newStartMin = parseFestivalTime(newStart);
  const newEndMin = parseFestivalTime(newEnd);

  for (const artist of existingArtists) {
    if (excludeId && artist.id === excludeId) continue;

    const existStart = parseFestivalTime(artist.start);
    const existEnd = parseFestivalTime(artist.end);

    if (newStartMin < existEnd && newEndMin > existStart) {
      return true;
    }
  }
  return false;
}

/**
 * Validate a time string format "HH:MM"
 */
export function isValidTimeFormat(str) {
  if (!str || typeof str !== 'string') return false;
  const match = str.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return false;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

/**
 * Check if a time is within the allowed festival range (10:00-03:00)
 */
export function isInFestivalRange(start, end) {
  const s = parseFestivalTime(start);
  const e = parseFestivalTime(end);
  const minTime = 10 * 60;       // 10:00
  const maxTime = 27 * 60;       // 03:00 next day
  return s >= minTime && e <= maxTime;
}
