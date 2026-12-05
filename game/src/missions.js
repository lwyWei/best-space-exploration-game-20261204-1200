// missions.js — one job: the survey contract. Five missions; finish them
// all and the Reach is charted — the mission-complete screen.

import { addLog, setScreen, showMessage } from './state.js';

export function missionById(state, id) {
  return state.missions.find((m) => m.id === id);
}

export function bumpMission(state, id, amount = 1) {
  const m = missionById(state, id);
  if (!m || m.done) return;
  m.progress = Math.min(m.target, m.progress + amount);
  if (m.progress >= m.target) {
    m.done = true;
    state.inv.credits += 25;
    addLog(state, `MISSION COMPLETE: ${m.title} — bonus +25 cr.`);
    showMessage(state, `Mission complete: ${m.title}  (+25 cr)`, 3);
    checkAllMissions(state);
  }
}

export function setMission(state, id, value) {
  const m = missionById(state, id);
  if (!m || m.done) return;
  m.progress = Math.min(m.target, value);
  if (m.progress >= m.target) {
    m.done = true;
    state.inv.credits += 25;
    addLog(state, `MISSION COMPLETE: ${m.title} — bonus +25 cr.`);
    showMessage(state, `Mission complete: ${m.title}  (+25 cr)`, 3);
    checkAllMissions(state);
  }
}

function checkAllMissions(state) {
  if (state.missions.every((m) => m.done) && state.screen === 'playing') {
    setScreen(state, 'complete', 'All five survey missions complete — the Veridian Reach is charted.');
    addLog(state, 'All missions complete. The Reach is charted!');
  }
}

export function missionsDone(state) {
  return state.missions.filter((m) => m.done).length;
}
