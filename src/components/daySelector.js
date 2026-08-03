import { DAYS } from '../utils/constants.js';

/**
 * Initialize the day selector dropdown
 * @param {Function} onDayChange - callback when day changes, receives day key
 */
export function initDaySelector(onDayChange) {
  const select = document.getElementById('day-select');
  const info = document.getElementById('day-info');

  // Populate options
  DAYS.forEach(day => {
    const option = document.createElement('option');
    option.value = day.key;
    option.textContent = day.label;
    select.appendChild(option);
  });

  // Set info text
  function updateInfo(dayKey) {
    const day = DAYS.find(d => d.key === dayKey);
    if (day) {
      info.textContent = day.info;
    }
  }

  // Event listener
  select.addEventListener('change', () => {
    updateInfo(select.value);
    onDayChange(select.value);
  });

  // Initialize with first day
  updateInfo(select.value);

  return {
    getCurrentDay: () => select.value,
    setDay: (dayKey) => {
      select.value = dayKey;
      updateInfo(dayKey);
    }
  };
}
