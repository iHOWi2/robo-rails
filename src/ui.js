import { save, persist } from './storage.js';
import { SKINS, UPGRADE_PRICES, POWER_BASE, POWERUPS } from './config.js';
import { iconCanvas } from './textures.js';

const RU = (navigator.language || 'en').toLowerCase().startsWith('ru');
const L = {
  play: ['ИГРАТЬ', 'PLAY'], shop: ['МАГАЗИН', 'SHOP'], settings: ['НАСТРОЙКИ', 'SETTINGS'],
  best: ['Рекорд', 'Best'], score: ['Счёт', 'Score'], coins: ['Монеты', 'Coins'],
  paused: ['ПАУЗА', 'PAUSED'], resume: ['ПРОДОЛЖИТЬ', 'RESUME'], restart: ['ЗАНОВО', 'RESTART'], menu: ['В МЕНЮ', 'MENU'],
  again: ['ЕЩЁ РАЗ', 'PLAY AGAIN'], newBest: ['НОВЫЙ РЕКОРД!', 'NEW BEST!'], crash: ['АВАРИЯ!', 'CRASHED!'], caught: ['ПОЙМАН!', 'CAUGHT!'],
  revive: ['ПРОДОЛЖИТЬ', 'CONTINUE'], skins: ['СКИНЫ', 'SKINS'], upgrades: ['БОНУСЫ', 'UPGRADES'],
  select: ['ВЫБРАТЬ', 'SELECT'], selected: ['ВЫБРАНО', 'SELECTED'], max: ['МАКС', 'MAX'], back: ['НАЗАД', 'BACK'],
  sfx: ['Звуки', 'Sound'], music: ['Музыка', 'Music'], quality: ['Графика', 'Graphics'],
  high: ['ВЫСОКАЯ', 'HIGH'], low: ['НИЗКАЯ', 'LOW'], on: ['ВКЛ', 'ON'], off: ['ВЫКЛ', 'OFF'],
  noCoins: ['Не хватает монет', 'Not enough coins'], sec: [' с', 's'],
  hint: ['Свайп ← → — смена пути\n↑ прыжок · ↓ перекат', 'Swipe ← → to change lanes\n↑ jump · ↓ roll'],
  magnet: ['Магнит', 'Magnet'], double: ['Двойные очки', 'Double score'], boots: ['Прыгучие ботинки', 'Jump boots'],
  rocket: ['Ракета', 'Rocket'], shield: ['Щит', 'Shield'],
};
export const t = (k) => (L[k] ? L[k][RU ? 0 : 1] : k);
const $ = (s) => document.querySelector(s);

export class UI {
  constructor(handlers) {
    this.h = handlers;
    this.screen = 'loading'; this.tab = 'skins'; this.pEls = {};
    document.documentElement.lang = RU ? 'ru' : 'en';
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      handlers.click?.();
      this.act(b.dataset.act, b.dataset.arg);
    });
    this.icons = {};
    for (const k of POWERUPS) this.icons[k] = iconCanvas(k).toDataURL();
    this.elScore = $('#h-score'); this.elCoins = $('#h-coins'); this.elMult = $('#h-mult');
    this.elHint = $('#hint'); this.elCount = $('#count'); this.elToast = $('#toast');
  }

  act(a, arg) {
    switch (a) {
      case 'shop': this.renderShop(); this.show('shop'); break;
      case 'settings': this.renderSettings(); this.show('settings'); break;
      case 'tab': this.tab = arg; this.renderShop(); break;
      case 'back': this.refreshMenu(); this.show('menu'); break;
      case 'skin': {
        const s = SKINS.find((x) => x.id === arg);
        if (!s) break;
        if (save.skins.includes(arg)) save.skin = arg;
        else if (save.coins >= s.price) { save.coins -= s.price; save.skins.push(arg); save.skin = arg; this.h.buy?.(); }
        else { this.toast(t('noCoins')); break; }
        persist(); this.h.skin?.(); this.renderShop();
        break;
      }
      case 'upgrade': {
        const lv = save.up[arg];
        if (lv >= UPGRADE_PRICES.length) break;
        if (save.coins < UPGRADE_PRICES[lv]) { this.toast(t('noCoins')); break; }
        save.coins -= UPGRADE_PRICES[lv]; save.up[arg] = lv + 1;
        persist(); this.h.buy?.(); this.renderShop();
        break;
      }
      case 'toggle':
        if (arg === 'quality') save.quality = save.quality === 'high' ? 'low' : 'high';
        else save[arg] = !save[arg];
        persist(); this.h.settings?.(); this.renderSettings();
        break;
      default: this.h[a]?.(arg);
    }
  }

  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id);
    this.screen = id;
  }

  hud(on) { $('#hud').classList.toggle('show', on); }
  loading(p) { $('#loadbar').style.width = Math.round(4 + p * 96) + '%'; }

  refreshMenu() { $('#m-coins').textContent = save.coins; $('#m-best').textContent = save.best; }

  renderShop() {
    $('#s-coins').textContent = save.coins;
    document.querySelectorAll('#shop .tab').forEach((b) => b.classList.toggle('on', b.dataset.arg === this.tab));
    const coin = '<i class="coin"></i>';
    let html = '';
    if (this.tab === 'skins') {
      for (const s of SKINS) {
        const own = save.skins.includes(s.id), sel = save.skin === s.id;
        html += `<div class="item"><i class="sw" style="background:${s.css}"></i><div class="nm">${RU ? s.ru : s.en}</div>`
          + `<button class="btn sm ${sel ? 'off' : own ? 'alt' : ''}" data-act="skin" data-arg="${s.id}">${sel ? t('selected') : own ? t('select') : coin + s.price}</button></div>`;
      }
    } else {
      const n = UPGRADE_PRICES.length;
      for (const k of ['magnet', 'double', 'boots', 'rocket']) {
        const lv = save.up[k], max = lv >= n;
        html += `<div class="item"><img src="${this.icons[k]}" alt=""><div class="nm">${t(k)}<small>${POWER_BASE[k] + lv * 2}${t('sec')} · ${'●'.repeat(lv)}${'○'.repeat(n - lv)}</small></div>`
          + `<button class="btn sm ${max ? 'off' : ''}" data-act="upgrade" data-arg="${k}">${max ? t('max') : coin + UPGRADE_PRICES[lv]}</button></div>`;
      }
    }
    $('#shop-list').innerHTML = html;
  }

  renderSettings() {
    const row = (key, on, text) => `<div class="item"><div class="nm">${t(key)}</div><button class="btn sm ${on ? '' : 'off'}" data-act="toggle" data-arg="${key}">${text}</button></div>`;
    $('#set-list').innerHTML = row('sfx', save.sfx, t(save.sfx ? 'on' : 'off'))
      + row('music', save.music, t(save.music ? 'on' : 'off'))
      + row('quality', save.quality === 'high', t(save.quality));
  }

  stats(score, coins, dbl) {
    if (score !== this._s) { this._s = score; this.elScore.textContent = score; }
    if (coins !== this._c) { this._c = coins; this.elCoins.textContent = coins; }
    if (dbl !== this._d) { this._d = dbl; this.elMult.textContent = dbl ? 'x2' : 'x1'; this.elMult.classList.toggle('on', dbl); }
  }

  powers(pw, max) {
    for (const k in pw) {
      let el = this.pEls[k];
      if (pw[k] > 0) {
        if (!el) {
          el = this.pEls[k] = document.createElement('div');
          el.className = 'pw';
          el.innerHTML = `<img src="${this.icons[k]}" alt=""><div><i></i></div>`;
          el._bar = el.querySelector('i');
          $('#powers').appendChild(el);
        }
        el._bar.style.width = Math.max(0, Math.min(100, (pw[k] / max[k]) * 100)) + '%';
      } else if (el) { el.remove(); this.pEls[k] = null; }
    }
  }

  hint(text, secs) {
    this.elHint.textContent = text; this.elHint.classList.add('show');
    clearTimeout(this._ht);
    this._ht = setTimeout(() => this.elHint.classList.remove('show'), secs * 1000);
  }

  count(n) {
    const e = this.elCount;
    e.textContent = n > 0 ? n : '';
    e.classList.remove('tick'); void e.offsetWidth; if (n > 0) e.classList.add('tick');
  }

  toast(msg) {
    this.elToast.textContent = msg; this.elToast.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.elToast.classList.remove('show'), 1600);
  }

  over(d) {
    $('#o-title').textContent = t(d.reason === 'caught' ? 'caught' : 'crash');
    $('#o-new').classList.toggle('show', d.newBest);
    $('#o-score').textContent = d.score; $('#o-best').textContent = d.best; $('#o-coins').textContent = d.coins;
    const rv = $('#o-revive');
    rv.style.display = d.can ? '' : 'none';
    rv.innerHTML = `${t('revive')} <i class="coin"></i>${d.cost}`;
    this.show('over');
  }
}
