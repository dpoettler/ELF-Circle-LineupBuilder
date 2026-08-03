import { STAGE_COLORS } from '../utils/constants.js';
import { parseFestivalTime, formatTime } from '../utils/validation.js';
import { removeArtist } from '../utils/api.js';

const PIXELS_PER_MINUTE = 5; // 5px per minute = 300px per hour
const MIN_BLOCK_WIDTH = 60;

/**
 * Render the timeline for a specific day
 * @param {string} dayKey - the day key
 * @param {object} dayData - { stages: [...] }
 * @param {object} handlers - { onAddArtist, onEditArtist, onRemoveStage, onConfirmRemoveArtist }
 */
export function renderTimeline(dayKey, dayData, handlers) {
  const container = document.getElementById('timeline-container');
  const emptyState = document.getElementById('timeline-empty');

  if (!dayData || !dayData.stages || dayData.stages.length === 0) {
    container.style.display = 'none';
    emptyState.style.display = 'flex';
    return;
  }

  container.style.display = 'block';
  emptyState.style.display = 'none';

  // Calculate time range based on artists
  let { minTime, maxTime } = getTimeRange(dayData);

  // Default range if no artists
  if (minTime === Infinity) {
    minTime = 18 * 60; // 18:00
    maxTime = 24 * 60; // midnight
  } else {
    // Add padding: round down to previous 30 mins, round up to next 30 mins
    minTime = Math.floor(minTime / 30) * 30;
    maxTime = Math.ceil(maxTime / 30) * 30;
    // Add 1 hour padding on each side for better UX if possible
    if (minTime > 10 * 60) minTime -= 30; // don't go before 10:00 if possible, but 30m is fine
    maxTime += 30;
  }

  // Ensure minimum width (4 hours)
  if (maxTime - minTime < 4 * 60) {
    maxTime = minTime + 4 * 60;
  }

  const totalMinutes = maxTime - minTime;
  const timelineWidth = totalMinutes * PIXELS_PER_MINUTE;

  // Build HTML
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'timeline-grid';

  // Time header
  const timeHeader = document.createElement('div');
  timeHeader.className = 'timeline-time-header';

  const spacer = document.createElement('div');
  spacer.className = 'time-header-spacer';
  timeHeader.appendChild(spacer);

  const timeScroll = document.createElement('div');
  timeScroll.className = 'time-header-scroll';
  timeScroll.style.width = `${timelineWidth}px`;

  timeScroll.style.position = 'relative';

  // 30min ticks
  for (let m = minTime; m <= maxTime; m += 30) {
    const tick = document.createElement('div');
    tick.className = 'time-header-tick';
    tick.style.position = 'absolute';
    tick.style.left = `${(m - minTime) * PIXELS_PER_MINUTE}px`;
    tick.textContent = formatTime(m);
    timeScroll.appendChild(tick);
  }

  timeHeader.appendChild(timeScroll);
  grid.appendChild(timeHeader);

  // Stage rows
  dayData.stages.forEach(stage => {
    const row = createStageRow(stage, minTime, timelineWidth, dayKey, handlers);
    grid.appendChild(row);
  });

  container.appendChild(grid);
}


function getTimeRange(dayData) {
  let minTime = Infinity;
  let maxTime = -Infinity;

  for (const stage of dayData.stages) {
    for (const artist of stage.artists) {
      const start = parseFestivalTime(artist.start);
      const end = parseFestivalTime(artist.end);
      if (start < minTime) minTime = start;
      if (end > maxTime) maxTime = end;
    }
  }

  return { minTime, maxTime };
}


function createStageRow(stage, minTime, timelineWidth, dayKey, handlers) {
  const row = document.createElement('div');
  row.className = 'stage-row';

  const colors = STAGE_COLORS[stage.name] || { bg: '#ccc', border: '#aaa', text: '#fff' };

  // Stage label
  const label = document.createElement('div');
  label.className = 'stage-label';

  const labelText = document.createElement('span');
  labelText.className = 'stage-label-text';
  labelText.textContent = stage.name;
  labelText.title = stage.name;
  labelText.style.color = colors.bg;

  const removeBtn = document.createElement('button');
  removeBtn.className = 'stage-remove-btn';
  removeBtn.innerHTML = '✕';
  removeBtn.title = `Remove ${stage.name}`;
  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onRemoveStage(stage.name);
  });

  label.appendChild(labelText);
  label.appendChild(removeBtn);

  // Timeline area
  const timeline = document.createElement('div');
  timeline.className = 'stage-timeline';
  timeline.style.width = `${timelineWidth}px`;

  // Click on empty area to add artist
  timeline.addEventListener('click', (e) => {
    if (e.target === timeline) {
      handlers.onAddArtist(stage.name);
    }
  });

  // Grid lines (every 30 mins)
  const totalMinutes = timelineWidth / PIXELS_PER_MINUTE;
  for (let m = 0; m <= totalMinutes; m += 30) {
    const line = document.createElement('div');
    line.className = 'timeline-grid-line';
    line.style.left = `${m * PIXELS_PER_MINUTE}px`;
    timeline.appendChild(line);
  }

  // Artist blocks
  stage.artists.forEach(artist => {
    const block = createArtistBlock(artist, minTime, colors, dayKey, stage.name, handlers);
    timeline.appendChild(block);
  });

  row.appendChild(label);
  row.appendChild(timeline);

  return row;
}

function createArtistBlock(artist, minTime, colors, dayKey, stageName, handlers) {
  const startMin = parseFestivalTime(artist.start);
  const endMin = parseFestivalTime(artist.end);
  const leftPx = (startMin - minTime) * PIXELS_PER_MINUTE;
  const widthPx = Math.max((endMin - startMin) * PIXELS_PER_MINUTE, MIN_BLOCK_WIDTH);

  const block = document.createElement('div');
  block.className = 'artist-block';
  block.style.left = `${leftPx}px`;
  block.style.width = `${widthPx}px`;
  block.style.setProperty('--stage-color', colors.bg);

  // Image
  if (artist.imageUrl) {
    const img = document.createElement('img');
    img.className = 'artist-block-img';
    img.src = artist.imageUrl;
    img.alt = artist.name;
    img.onerror = () => {
      img.replaceWith(createPlaceholderImg(artist.name));
    };
    block.appendChild(img);
  } else {
    block.appendChild(createPlaceholderImg(artist.name));
  }

  // Info
  const info = document.createElement('div');
  info.className = 'artist-block-info';

  const name = document.createElement('div');
  name.className = 'artist-block-name';
  name.textContent = artist.name;
  name.title = artist.name;

  const time = document.createElement('div');
  time.className = 'artist-block-time';
  time.textContent = `${artist.start} • ${artist.end}`;

  info.appendChild(name);
  info.appendChild(time);
  block.appendChild(info);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'artist-block-delete';
  deleteBtn.innerHTML = '✕';
  deleteBtn.title = 'Remove artist';
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onConfirmRemoveArtist(artist.name, () => {
      removeArtist(dayKey, stageName, artist.id);
    });
  });
  block.appendChild(deleteBtn);

  // Click to edit
  block.addEventListener('click', (e) => {
    if (e.target === deleteBtn) return;
    handlers.onEditArtist(stageName, artist);
  });

  return block;
}

function createPlaceholderImg(name) {
  const placeholder = document.createElement('div');
  placeholder.className = 'artist-block-img-placeholder';
  placeholder.textContent = name.charAt(0).toUpperCase();
  return placeholder;
}

/**
 * Render the timeline for export (full size, no scroll, off-screen)
 * Returns the DOM element for html2canvas
 */
export function renderExportTimeline(dayKey, dayLabel, dayData) {
  const existing = document.querySelector('.export-canvas-container');
  if (existing) existing.remove();

  const wrapper = document.createElement('div');
  wrapper.className = 'export-canvas-container';
  wrapper.style.position = 'absolute';
  wrapper.style.top = '-9999px';
  wrapper.style.left = '-9999px';
  wrapper.style.background = '#ffffff';
  wrapper.style.padding = '30px';
  wrapper.style.fontFamily = "'Outfit', sans-serif";
  wrapper.style.color = '#1a1a1a';

  // Title
  const title = document.createElement('h1');
  title.style.fontSize = '28px';
  title.style.fontWeight = '800';
  title.style.marginBottom = '8px';
  title.style.color = '#1a1a1a';
  title.textContent = `Electric Love 2027 - ${dayLabel}`;
  wrapper.appendChild(title);

  // Subtitle
  const sub = document.createElement('p');
  sub.style.fontSize = '14px';
  sub.style.color = '#999';
  sub.style.marginBottom = '24px';
  sub.textContent = 'Lineup Builder Export';
  wrapper.appendChild(sub);

  if (!dayData || !dayData.stages || dayData.stages.length === 0) {
    const empty = document.createElement('p');
    empty.style.color = '#999';
    empty.textContent = 'No stages configured for this day.';
    wrapper.appendChild(empty);
    document.body.appendChild(wrapper);
    return wrapper;
  }

  // Calculate time range based on artists
  let { minTime, maxTime } = getTimeRange(dayData);

  if (minTime === Infinity) {
    minTime = 18 * 60;
    maxTime = 24 * 60;
  } else {
    minTime = Math.floor(minTime / 30) * 30;
    maxTime = Math.ceil(maxTime / 30) * 30;
    if (minTime > 10 * 60) minTime -= 30;
    maxTime += 30;
  }

  if (maxTime - minTime < 4 * 60) {
    maxTime = minTime + 4 * 60;
  }

  const totalMinutes = maxTime - minTime;
  const pxPerMin = 5;
  const timelineWidth = totalMinutes * pxPerMin;
  const labelWidth = 180;
  const rowHeight = 72;
  const headerHeight = 40;

  // Container
  const container = document.createElement('div');
  container.style.border = 'none';
  container.style.borderRadius = '0';
  container.style.overflow = 'hidden';
  container.style.background = '#fff';
  container.style.width = `${labelWidth + timelineWidth}px`;

  // Time header
  const timeHeader = document.createElement('div');
  timeHeader.style.display = 'flex';
  timeHeader.style.height = `${headerHeight}px`;
  timeHeader.style.borderBottom = '1px solid #e6e6fa';
  timeHeader.style.background = '#ffffff';

  const spacer = document.createElement('div');
  spacer.style.width = `${labelWidth}px`;
  spacer.style.minWidth = `${labelWidth}px`;
  spacer.style.borderRight = '1px solid #e6e6fa';
  timeHeader.appendChild(spacer);

  const timeHeaderScroll = document.createElement('div');
  timeHeaderScroll.style.position = 'relative';
  timeHeaderScroll.style.width = `${timelineWidth}px`;
  timeHeaderScroll.style.height = '100%';
  timeHeader.appendChild(timeHeaderScroll);

  for (let m = minTime; m <= maxTime; m += 30) {
    const tick = document.createElement('div');
    tick.style.position = 'absolute';
    tick.style.left = `${(m - minTime) * pxPerMin}px`;
    tick.style.top = '0';
    tick.style.bottom = '0';
    tick.style.transform = 'translateX(-50%)';
    tick.style.display = 'flex';
    tick.style.alignItems = 'center';
    tick.style.justifyContent = 'center';
    tick.style.fontSize = '12px';
    tick.style.fontWeight = '700';
    tick.style.fontFamily = "'Inter', sans-serif";
    tick.style.color = '#1a1a1a';
    tick.textContent = formatTime(m);
    timeHeaderScroll.appendChild(tick);
  }

  container.appendChild(timeHeader);

  // Stage rows
  dayData.stages.forEach(stage => {
    const colors = STAGE_COLORS[stage.name] || { bg: '#ccc', border: '#aaa', text: '#fff' };

    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.height = `${rowHeight}px`;
    row.style.borderBottom = '1px solid #e6e6fa';

    // Label
    const label = document.createElement('div');
    label.style.width = `${labelWidth}px`;
    label.style.minWidth = `${labelWidth}px`;
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '8px';
    label.style.padding = '0 16px';
    label.style.borderRight = '1px solid #e6e6fa';
    label.style.background = '#fff';

    const labelText = document.createElement('span');
    labelText.style.fontSize = '14px';
    labelText.style.fontWeight = '700';
    labelText.style.textTransform = 'uppercase';
    labelText.style.color = colors.bg;
    labelText.textContent = stage.name;
    label.appendChild(labelText);

    row.appendChild(label);

    // Timeline area
    const timeline = document.createElement('div');
    timeline.style.position = 'relative';
    timeline.style.width = `${timelineWidth}px`;
    timeline.style.height = '100%';

    // Grid lines
    for (let m = 0; m <= totalMinutes; m += 30) {
      const line = document.createElement('div');
      line.style.position = 'absolute';
      line.style.top = '0';
      line.style.bottom = '0';
      line.style.left = `${m * pxPerMin}px`;
      line.style.width = '1px';
      line.style.background = '#e6e6fa';
      timeline.appendChild(line);
    }

    // Artist blocks
    stage.artists.forEach(artist => {
      const startMin = parseFestivalTime(artist.start);
      const endMin = parseFestivalTime(artist.end);
      const leftPx = (startMin - minTime) * pxPerMin;
      const widthPx = Math.max((endMin - startMin) * pxPerMin, 60);

      const block = document.createElement('div');
      block.style.position = 'absolute';
      block.style.top = '4px';
      block.style.bottom = '4px';
      block.style.left = `${leftPx}px`;
      block.style.width = `${widthPx}px`;
      block.style.borderRadius = '0';
      block.style.display = 'flex';
      block.style.alignItems = 'stretch';
      block.style.overflow = 'hidden';
      block.style.background = '#fff';
      block.style.border = `1px solid ${colors.bg}`;

      if (artist.imageUrl) {
        const img = document.createElement('img');
        img.src = artist.imageUrl;
        img.alt = artist.name;
        img.style.width = 'auto';
        img.style.height = '100%';
        img.style.aspectRatio = '1/1';
        img.style.borderRadius = '0';
        img.style.objectFit = 'cover';
        img.style.border = 'none';
        img.style.borderRight = `1px solid ${colors.bg}`;
        img.crossOrigin = 'anonymous';
        block.appendChild(img);
      } else {
        const img = document.createElement('div');
        img.style.width = 'auto';
        img.style.height = '100%';
        img.style.aspectRatio = '1/1';
        img.style.borderRadius = '0';
        img.style.borderRight = `1px solid ${colors.bg}`;
        img.style.background = 'rgba(0, 0, 0, 0.05)';
        img.style.display = 'flex';
        img.style.alignItems = 'center';
        img.style.justifyContent = 'center';
        img.style.fontSize = '16px';
        img.style.fontWeight = '600';
        img.style.color = colors.bg;
        img.textContent = artist.name.charAt(0).toUpperCase();
        block.appendChild(img);
      }

      const infoDiv = document.createElement('div');
      infoDiv.style.overflow = 'hidden';
      infoDiv.style.padding = '6px 10px';
      infoDiv.style.display = 'flex';
      infoDiv.style.flexDirection = 'column';
      infoDiv.style.justifyContent = 'center';

      const nameEl = document.createElement('div');
      nameEl.style.fontSize = '14px';
      nameEl.style.fontWeight = '700';
      nameEl.style.textTransform = 'uppercase';
      nameEl.style.whiteSpace = 'nowrap';
      nameEl.style.overflow = 'hidden';
      nameEl.style.textOverflow = 'ellipsis';
      nameEl.style.color = colors.bg;
      nameEl.textContent = artist.name;

      const timeEl = document.createElement('div');
      timeEl.style.fontSize = '11px';
      timeEl.style.fontFamily = "'Inter', sans-serif";
      timeEl.style.color = '#000';
      timeEl.style.fontWeight = '700';
      timeEl.style.marginTop = '2px';
      timeEl.textContent = `${artist.start} • ${artist.end}`;

      infoDiv.appendChild(nameEl);
      infoDiv.appendChild(timeEl);
      block.appendChild(infoDiv);

      timeline.appendChild(block);
    });

    row.appendChild(timeline);
    container.appendChild(row);
  });

  wrapper.appendChild(container);
  document.body.appendChild(wrapper);
  return wrapper;
}
