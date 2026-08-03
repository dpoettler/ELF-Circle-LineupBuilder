import { addArtist, updateArtist } from '../utils/api.js';
import { isValidTimeRange, isValidTimeFormat, hasOverlap, isInFestivalRange } from '../utils/validation.js';

let currentDay = null;
let currentLineup = null;

/**
 * Initialize the artist form modal
 * @param {Function} getDay - returns current selected day key
 */
export function initArtistForm(getDay) {
  const modal = document.getElementById('artist-modal');
  const form = document.getElementById('artist-form');
  const title = document.getElementById('modal-title');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('modal-cancel');
  const submitBtn = document.getElementById('modal-submit');
  const imageInput = document.getElementById('artist-image');
  const imagePreview = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');

  // Image preview
  imageInput.addEventListener('input', () => {
    const url = imageInput.value.trim();
    if (url) {
      previewImg.src = url;
      previewImg.onload = () => { imagePreview.style.display = 'block'; };
      previewImg.onerror = () => { imagePreview.style.display = 'none'; };
    } else {
      imagePreview.style.display = 'none';
    }
  });

  function openModal(stageName, artist = null) {
    const isEdit = !!artist;
    title.textContent = isEdit ? 'Edit Artist' : 'Add Artist';
    submitBtn.textContent = isEdit ? 'Save Changes' : 'Add Artist';

    document.getElementById('artist-id').value = artist?.id || '';
    document.getElementById('artist-stage').value = stageName;
    document.getElementById('artist-name').value = artist?.name || '';
    document.getElementById('artist-start').value = artist?.start || '';
    document.getElementById('artist-end').value = artist?.end || '';
    imageInput.value = artist?.imageUrl || '';

    // Trigger image preview
    if (artist?.imageUrl) {
      previewImg.src = artist.imageUrl;
      imagePreview.style.display = 'block';
    } else {
      imagePreview.style.display = 'none';
    }

    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('artist-name').focus(), 100);
  }

  function closeModal() {
    modal.style.display = 'none';
    form.reset();
    imagePreview.style.display = 'none';
  }

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Form submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const day = getDay();
    const stageName = document.getElementById('artist-stage').value;
    const artistId = document.getElementById('artist-id').value;
    const name = document.getElementById('artist-name').value.trim();
    const start = document.getElementById('artist-start').value;
    const end = document.getElementById('artist-end').value;
    const imageUrl = imageInput.value.trim();

    // Validate
    if (!name) {
      showToast('Please enter an artist name', 'error');
      return;
    }

    if (!isValidTimeFormat(start) || !isValidTimeFormat(end)) {
      showToast('Please enter valid times (HH:MM)', 'error');
      return;
    }

    if (!isValidTimeRange(start, end)) {
      showToast('Start time must be before end time', 'error');
      return;
    }

    if (!isInFestivalRange(start, end)) {
      showToast('Set must be between 10:00 and 03:00', 'error');
      return;
    }

    // Check overlap on client side
    const dayData = currentLineup?.[day];
    if (dayData) {
      const stage = dayData.stages.find(s => s.name === stageName);
      if (stage && hasOverlap(stage.artists, start, end, artistId || null)) {
        showToast('Time overlap with another artist on this stage!', 'error');
        return;
      }
    }

    const artistData = { name, start, end, imageUrl };

    if (artistId) {
      // Update
      artistData.id = artistId;
      updateArtist(day, stageName, artistData);
    } else {
      // Add
      addArtist(day, stageName, artistData);
    }

    closeModal();
  });

  // Keyboard shortcut
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display === 'flex') {
      closeModal();
    }
  });

  function showToast(message, type) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { message, type } }));
  }

  return {
    open(stageName, artist = null) {
      openModal(stageName, artist);
    },
    update(lineup) {
      currentLineup = lineup;
    },
    setDay(day) {
      currentDay = day;
    }
  };
}
