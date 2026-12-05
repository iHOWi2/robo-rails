const KEY = 'robo-rails-save-v1';

const DEF = {
  coins: 0, best: 0, runs: 0,
  skin: 'classic', skins: ['classic'],
  up: { magnet: 0, double: 0, boots: 0, rocket: 0 },
  sfx: true, music: true, quality: 'high',
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEF, ...raw, up: { ...DEF.up, ...(raw.up || {}) }, skins: Array.isArray(raw.skins) ? raw.skins : ['classic'] };
  } catch {
    return { ...DEF, up: { ...DEF.up }, skins: ['classic'] };
  }
}

export const save = load();

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
}
