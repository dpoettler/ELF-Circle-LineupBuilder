export const STAGES = [
  'Mainstage',
  'Hard Dance Valley',
  'Club Circus',
  'BlueBoxx',
  'Heineken Star Club',
  'Shutdown Stage',
  'Nordic Spirit Hut',
  'Organics Beach',
  'Napoleon Grill Area'
];

export const DAYS = [
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
];

export const STAGE_COLORS = {
  'Mainstage': { bg: '#ff90ca', border: '#e87ab3', text: '#fff' },
  'Club Circus': { bg: '#9876e7', border: '#8466d0', text: '#fff' },
  'Hard Dance Valley': { bg: '#ffab2f', border: '#e69620', text: '#fff' },
  'Heineken Star Club': { bg: '#20935a', border: '#1a7d4c', text: '#fff' },
  'Shutdown Stage': { bg: '#ff4948', border: '#e03a39', text: '#fff' },
  'BlueBoxx': { bg: '#518ce6', border: '#4278cc', text: '#fff' },
  'Nordic Spirit Hut': { bg: '#6bbfb7', border: '#55a89f', text: '#fff' },
  'Organics Beach': { bg: '#c4a35a', border: '#ad8f4d', text: '#fff' },
  'Napoleon Grill Area': { bg: '#e07850', border: '#c66a45', text: '#fff' }
};

export function createEmptyLineup() {
  const lineup = {};
  for (const day of DAYS) {
    lineup[day.key] = { stages: [] };
  }
  return lineup;
}
