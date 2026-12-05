export const LANE = 2.2;
export const CELL = 12;
export const TILE = 24;
export const TILES = 10;
export const TRAIN_H = 3.5;
export const TRAIN_W = 1.9;
export const RAMP_L = 7;
export const GRAVITY = 55;
export const JUMP_V = 15.5;
export const BOOT_JUMP_V = 22;
export const ROLL_T = 0.62;
export const ROCKET_Y = 7;
export const SPEED0 = 15;
export const SPEED1 = 31;
export const RAMP_TIME = 170;

export const laneX = (l) => (l - 1) * LANE;

export const POWERUPS = ['magnet', 'double', 'shield', 'boots', 'rocket'];
export const POWER_BASE = { magnet: 8, double: 10, boots: 10, rocket: 6, shield: 25 };
export const UPGRADE_PRICES = [150, 400, 900, 2000];

export const SKINS = [
  { id: 'classic', ru: 'Классик', en: 'Classic', color: null, css: '#f2a024', price: 0 },
  { id: 'ruby', ru: 'Рубин', en: 'Ruby', color: '#e23b3b', css: '#e23b3b', price: 300 },
  { id: 'aqua', ru: 'Аква', en: 'Aqua', color: '#14b8d4', css: '#14b8d4', price: 600 },
  { id: 'lime', ru: 'Лайм', en: 'Lime', color: '#7cc22e', css: '#7cc22e', price: 900 },
  { id: 'violet', ru: 'Ультрафиолет', en: 'Violet', color: '#8e4fd6', css: '#8e4fd6', price: 1500 },
  { id: 'pink', ru: 'Фламинго', en: 'Flamingo', color: '#ff5fa2', css: '#ff5fa2', price: 2200 },
  { id: 'chrome', ru: 'Хром', en: 'Chrome', color: '#e3e9f0', css: '#e3e9f0', price: 3000 },
  { id: 'shadow', ru: 'Тень', en: 'Shadow', color: '#2d3340', css: '#2d3340', price: 4500 },
  { id: 'gold', ru: 'Золото', en: 'Gold', color: '#ffcc1f', css: 'linear-gradient(135deg,#fff3a6,#ffcc1f 45%,#c98a00)', price: 7000 },
];
