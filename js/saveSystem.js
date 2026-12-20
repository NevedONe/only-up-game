const STORAGE_KEY = "only-up-jungle-save-v1";

const defaultSave = () => ({
  bestHeight: 0,
  highestDimension: 0,
  coins: 0,
  collectedCoins: [],
  achievements: [],
  checkpoint: null,
  volume: 60,
  quality: "high"
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const saved = JSON.parse(raw);
    return { ...defaultSave(), ...saved };
  } catch (error) {
    console.error("Der Spielstand konnte nicht geladen werden:", error);
    return defaultSave();
  }
}

export function saveGame(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Der Spielstand konnte nicht gespeichert werden:", error);
  }
}

export function resetSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Der Spielstand konnte nicht zurückgesetzt werden:", error);
  }
  return defaultSave();
}

export function unlockAchievement(state, id) {
  if (!state.achievements.includes(id)) {
    state.achievements.push(id);
    saveGame(state);
    return true;
  }
  return false;
}
