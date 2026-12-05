// log.js — one job: the discovery log, the running record of what the
// Wayfinder found. Kept in state; rendered by the HUD.

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function recentLog(state, count = 4) {
  return state.log.slice(0, count);
}
