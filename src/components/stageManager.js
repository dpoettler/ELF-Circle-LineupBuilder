import { STAGES, STAGE_COLORS } from '../utils/constants.js';
import { addStage, removeStage } from '../utils/api.js';

let currentDay = null;
let currentLineup = null;
let confirmCallback = null;

/**
 * Initialize the stage manager
 * @param {Function} getDay - returns the current selected day key
 */
export function initStageManager(getDay) {
  const addBtn = document.getElementById('add-stage-btn');
  const dropdown = document.getElementById('stage-dropdown');
  const dropdownList = document.getElementById('stage-dropdown-list');

  // Toggle dropdown
  addBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    renderDropdown();
    dropdown.classList.toggle('open');
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target) && e.target !== addBtn) {
      dropdown.classList.remove('open');
    }
  });

  function renderDropdown() {
    const day = getDay();
    const dayData = currentLineup?.[day];
    const existingStages = dayData?.stages?.map(s => s.name) || [];

    dropdownList.innerHTML = '';

    STAGES.forEach(stageName => {
      const item = document.createElement('div');
      item.className = 'stage-dropdown-item';
      const isDisabled = existingStages.includes(stageName);
      if (isDisabled) item.classList.add('disabled');

      const color = STAGE_COLORS[stageName] || { border: '#888' };
      item.innerHTML = `
        <span class="stage-color-dot" style="background: ${color.border}"></span>
        <span>${stageName}</span>
      `;

      if (!isDisabled) {
        item.addEventListener('click', () => {
          addStage(day, stageName);
          dropdown.classList.remove('open');
        });
      }

      dropdownList.appendChild(item);
    });
  }

  // Confirm modal
  const confirmModal = document.getElementById('confirm-modal');
  const confirmMessage = document.getElementById('confirm-message');
  const confirmOk = document.getElementById('confirm-ok');
  const confirmCancel = document.getElementById('confirm-cancel');
  const confirmClose = document.getElementById('confirm-close');

  function showConfirm(message, callback) {
    confirmMessage.textContent = message;
    confirmCallback = callback;
    confirmModal.style.display = 'flex';
  }

  function hideConfirm() {
    confirmModal.style.display = 'none';
    confirmCallback = null;
  }

  confirmOk.addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    hideConfirm();
  });

  confirmCancel.addEventListener('click', hideConfirm);
  confirmClose.addEventListener('click', hideConfirm);
  confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) hideConfirm();
  });

  return {
    update(lineup) {
      currentLineup = lineup;
    },
    setDay(day) {
      currentDay = day;
    },
    confirmRemoveStage(stageName) {
      showConfirm(
        `Remove "${stageName}" and all its artists from ${currentDay}?`,
        () => removeStage(currentDay, stageName)
      );
    },
    confirmRemoveArtist(artistName, callback) {
      showConfirm(
        `Remove "${artistName}" from the lineup?`,
        callback
      );
    }
  };
}
