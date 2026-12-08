import { formatCash, formatNumber, t, hasKey } from '../core/i18n';
import type { Objective } from '../sim/objectives';
import { icon } from './icons';
import type { InputMethod } from './input';
import { isCompact } from './compact';

type ToastKind = 'info' | 'good' | 'gold';
interface ToastEntry {
  el: HTMLDivElement;
  kind: ToastKind;
  born: number;
  ms: number;
  lines: number;
  timer: number;
  out: boolean;
}
/** Messages this close together share one card. */
const TOAST_MERGE_MS = 1200;
const TOAST_MAX_LINES = 3;
const TOAST_STALE_MS = 5000;
/** Toasts keep this far (px) from a top widget beside them, and narrow their column to no less than 2 × MIN_HALF. */
const TOAST_SIDE_GAP = 8;
const TOAST_MIN_HALF = 140;
const KIND_RANK: Record<ToastKind, number> = { info: 0, good: 1, gold: 2 };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

/** Top HUD: settings + level badge, star bar, cash, objective pill, hint, toasts, edge arrow. */
export class Hud {
  readonly root: HTMLDivElement;
  readonly gear: HTMLButtonElement;
  private readonly cashText: HTMLSpanElement;
  private readonly cashBox: HTMLDivElement;
  private readonly starFill: HTMLDivElement;
  private readonly starText: HTMLSpanElement;
  private readonly levelText: HTMLSpanElement;
  private readonly portrait: HTMLDivElement;
  private readonly levelRing: SVGCircleElement;
  private readonly objPill: HTMLDivElement;
  private readonly objIcon: HTMLSpanElement;
  private readonly objText: HTMLSpanElement;
  private readonly objStep: HTMLSpanElement;
  private readonly hint: HTMLDivElement;
  private readonly toasts: HTMLDivElement;
  readonly edge: HTMLDivElement;
  /** M2 side buttons (hidden until there is a squad / a match pitch). */
  readonly squadBtn: HTMLButtonElement;
  readonly leagueBtn: HTMLButtonElement;
  private readonly sideL: HTMLDivElement;
  private readonly sideR: HTMLDivElement;
  private readonly buttons = new Map<string, { btn: HTMLButtonElement; badge: HTMLElement; sub: HTMLElement; state: string }>();
  private readonly ticketBox: HTMLDivElement;
  private readonly ticketText: HTMLSpanElement;
  private shownCash = 0;
  private targetCash = 0;
  private hintMethod: string | null = null;
  private readonly toastList: ToastEntry[] = [];
  private readonly toastQueue: Array<{ text: string; kind: ToastKind; ms: number; at: number }> = [];

  constructor(parent: HTMLElement) {
    this.root = el('div', 'hud', parent);
    const tl = el('div', 'hud-tl', this.root);
    this.gear = el('button', 'btn-round gear', tl, icon('gear'));
    this.gear.setAttribute('aria-label', t('hud.settings'));
    const badge = el('div', 'badge', tl);
    badge.innerHTML = `<div class="portrait"></div><svg viewBox="0 0 44 44" class="ring"><circle cx="22" cy="22" r="19" class="ring-bg"/><circle cx="22" cy="22" r="19" class="ring-fg"/></svg>`;
    this.portrait = badge.querySelector('.portrait') as HTMLDivElement;
    this.levelRing = badge.querySelector('.ring-fg') as SVGCircleElement;
    this.levelText = el('span', 'badge-lv', badge);

    const tc = el('div', 'hud-tc', this.root);
    const bar = el('div', 'starbar', tc);
    el('span', 'starbar-icon', bar, icon('star'));
    const track = el('div', 'starbar-track', bar);
    this.starFill = el('div', 'starbar-fill', track);
    this.starText = el('span', 'starbar-text', track);

    const tr = el('div', 'hud-tr', this.root);
    const row = el('div', 'tr-row', tr);
    this.ticketBox = el('div', 'tickets hidden', row);
    this.cashBox = el('div', 'cash', row);
    el('span', 'cash-icon', this.cashBox, icon('cash'));
    this.cashText = el('span', 'cash-text', this.cashBox, '$0');
    el('span', 'ticket-icon', this.ticketBox, icon('ticket'));
    this.ticketText = el('span', 'ticket-text', this.ticketBox, '0');

    this.objPill = el('div', 'objective hidden', this.root);
    this.objIcon = el('span', 'obj-icon', this.objPill);
    this.objText = el('span', 'obj-text', this.objPill);
    this.objStep = el('span', 'obj-step hidden', this.objPill);

    this.hint = el('div', 'hint hidden', this.root);
    this.toasts = el('div', 'toasts', this.root);
    this.edge = el('div', 'edge-arrow hidden', this.root, icon('arrow'));
    const side = el('div', 'hud-side', this.root);
    this.sideL = side;
    this.sideR = el('div', 'hud-side right', this.root);
    this.squadBtn = el('button', 'btn-side hidden', side, `${icon('shirt')}<span>${t('hud.squad')}</span>`);
    this.leagueBtn = el('button', 'btn-side hidden', side, `${icon('trophy')}<span>${t('hud.league')}</span>`);
    this.squadBtn.setAttribute('aria-label', t('hud.squad'));
    this.leagueBtn.setAttribute('aria-label', t('hud.league'));
  }

  /**
   * Bottom (px) of the top HUD band as laid out now: corner widgets, star bar and objective pill. World labels and the
   * guide's edge pointer stay below it. Measures layout: call on resize / a few times a second, not per label.
   */
  bandBottom(): number {
    let y = 0;
    for (const el of this.root.querySelectorAll<HTMLElement>('.hud-tl, .hud-tc, .hud-tr, .objective')) {
      if (el.classList.contains('hidden') || el.offsetHeight === 0) continue;
      // layout box, not getBoundingClientRect: the pill's pop-in scale animation would make it read too short
      const top = (el.offsetParent?.getBoundingClientRect().top ?? 0) + el.offsetTop;
      if (top + el.offsetHeight > y) y = top + el.offsetHeight;
    }
    return y;
  }

  /**
   * Toasts sit just below whatever of the top HUD shares their column: the star bar, or the objective pill when it is
   * centred (portrait phones). A pill in the top-right corner no longer pushes them down to mid-screen on short
   * windows such as a YouTube Playables embed (DECISIONS §95).
   */
  placeToasts(): void {
    const vw = this.root.clientWidth;
    const mid = vw / 2;
    // widest the toasts' column can be (CSS: min(92vw, 520px)), narrowed so it stays clear of side widgets
    let half = Math.min(vw * 0.46, 260);
    let y = 0;
    for (const el of this.root.querySelectorAll<HTMLElement>('.hud-tl, .hud-tc, .hud-tr, .objective')) {
      if (el.classList.contains('hidden') || el.offsetHeight === 0) continue;
      const r = el.getBoundingClientRect();
      const bottom = (el.offsetParent?.getBoundingClientRect().top ?? 0) + el.offsetTop + el.offsetHeight;
      // a widget beside the middle narrows the column when the column stays readable; else the toasts go below it
      const room = r.left >= mid ? r.left - mid - TOAST_SIDE_GAP : r.right <= mid ? mid - r.right - TOAST_SIDE_GAP : -1;
      if (room >= half) continue;
      if (room >= TOAST_MIN_HALF) half = room;
      else if (bottom > y) y = bottom;
    }
    const width = Math.floor(half * 2) + 'px';
    if (this.toasts.style.width !== width) this.toasts.style.width = width;
    const top = Math.round(y + 6) + 'px';
    if (this.toasts.style.top !== top) this.toasts.style.top = top;
  }

  setCash(v: number, instant = false): void {
    this.targetCash = Math.floor(v);
    if (instant) {
      this.shownCash = this.targetCash;
      this.cashText.textContent = formatCash(this.shownCash);
    }
  }

  bumpCash(): void {
    this.cashBox.classList.remove('bump');
    void this.cashBox.offsetWidth;
    this.cashBox.classList.add('bump');
  }

  cashAnchor(): { x: number; y: number } {
    const r = this.cashBox.getBoundingClientRect();
    return { x: r.left + 22, y: r.top + r.height / 2 };
  }

  setStars(stars: number, total: number): void {
    // a full bar says nothing new (the objective pill points at the next gate): hide it
    const full = stars >= total;
    const bar = this.starFill.parentElement?.parentElement;
    if (bar && bar.classList.contains('hidden') !== full) bar.classList.toggle('hidden', full);
    this.starFill.style.width = `${Math.min(100, (stars / Math.max(1, total)) * 100)}%`;
    const txt = t('hud.stars', { stars, total });
    if (this.starText.textContent !== txt) this.starText.textContent = txt;
  }

  /** A side button (left or right column) with an optional red badge and a small sub line (e.g. a timer). */
  button(id: string, side: 'left' | 'right', iconId: string, label: string, onClick: () => void): HTMLButtonElement {
    const btn = el('button', 'btn-side hidden', side === 'left' ? this.sideL : this.sideR, `${icon(iconId)}<span class="bs-label">${label}</span>`);
    btn.setAttribute('aria-label', label);
    const badge = el('i', 'bs-badge hidden', btn);
    const sub = el('small', 'bs-sub hidden', btn);
    btn.addEventListener('click', onClick);
    this.buttons.set(id, { btn, badge, sub, state: '' });
    return btn;
  }

  /** Updates a side button only when something changed (called every frame). */
  setButton(id: string, visible: boolean, badge: string | null = null, sub: string | null = null): void {
    const b = this.buttons.get(id);
    if (!b) return;
    const key = `${visible}|${badge}|${sub}`;
    if (b.state === key) return;
    b.state = key;
    b.btn.classList.toggle('hidden', !visible);
    b.badge.classList.toggle('hidden', badge === null);
    if (badge !== null) b.badge.textContent = badge;
    b.sub.classList.toggle('hidden', sub === null);
    if (sub !== null) b.sub.textContent = sub;
  }

  setTickets(n: number, visible: boolean): void {
    this.ticketBox.classList.toggle('hidden', !visible);
    const s = String(n);
    if (this.ticketText.textContent !== s) {
      this.ticketText.textContent = s;
      bounce(this.ticketBox);
    }
  }

  setSideButtons(squad: boolean, league: boolean): void {
    this.squadBtn.classList.toggle('hidden', !squad);
    this.leagueBtn.classList.toggle('hidden', !league);
  }

  bumpStars(): void {
    const bar = this.starFill.parentElement?.parentElement;
    if (!bar) return;
    bar.classList.remove('bump');
    void bar.offsetWidth;
    bar.classList.add('bump');
  }

  /** Rendered coach face (data URL). */
  setPortrait(url: string): void {
    this.portrait.style.backgroundImage = `url(${url})`;
  }

  setLevel(level: number, progress: number): void {
    const txt = t('hud.level', { level });
    if (this.levelText.textContent !== txt) {
      this.levelText.textContent = txt;
      bounce(this.levelText);
    }
    const c = 2 * Math.PI * 19;
    this.levelRing.style.strokeDasharray = `${c}`;
    this.levelRing.style.strokeDashoffset = `${c * (1 - Math.max(0, Math.min(1, progress)))}`;
  }

  /** `iconUrl`: icon rendered from the real 3D model (icon atlas); falls back to the SVG icon. */
  setObjective(o: Objective | null, iconUrl?: string): void {
    if (!o) {
      this.objPill.classList.add('hidden');
      return;
    }
    const params: Record<string, string | number> = { ...(o.params ?? {}) };
    if (typeof params.name === 'string' && hasKey(params.name)) params.name = t(params.name);
    this.objIcon.innerHTML = iconUrl ? `<img alt="" src="${iconUrl}">` : icon(o.icon === 'sign' ? 'sign' : o.icon);
    this.objText.textContent = t(o.key, params);
    this.objStep.classList.toggle('hidden', !o.step);
    if (o.step) this.objStep.textContent = t('tut.step', { n: o.step.n, total: o.step.total });
    this.objPill.classList.remove('hidden');
    this.objPill.classList.remove('pop');
    void this.objPill.offsetWidth;
    this.objPill.classList.add('pop');
  }

  /**
   * Movement hint for the player's input method. `focused` false (desktop, the page around our iframe has the
   * keyboard): browsers don't let an embedded game take focus on its own, so ask for one click first.
   */
  showHint(method: InputMethod | null, focused = true): void {
    const key = method ? method + (focused ? '' : ':nofocus') : null;
    if (key === this.hintMethod) return;
    this.hintMethod = key;
    if (!method) {
      this.hint.classList.add('hidden');
      return;
    }
    if (method === 'touch') {
      this.hint.innerHTML = `<div class="hint-touch"><span class="finger"></span><span class="ring"></span></div><span class="hint-text">${t('hint.touch')}</span>`;
    } else {
      this.hint.innerHTML = `<div class="hint-keys"><div class="keys"><span class="k k-w">W</span><span class="k k-a">A</span><span class="k k-s">S</span><span class="k k-d">D</span></div><span class="mouse"><span class="mouse-btn"></span></span></div><span class="hint-text">${t(focused ? 'hint.desktop' : 'hint.desktop_click')}</span>`;
    }
    this.hint.classList.remove('hidden');
  }

  private infoEl: HTMLDivElement | null = null;
  private infoTimer = 0;

  /** "What is this?" card for a tapped station / object (never pauses; fades after a few seconds). */
  showInfo(title: string, text: string, iconUrl?: string): void {
    if (!this.infoEl) this.infoEl = el('div', 'info-card hidden', this.root);
    const e = this.infoEl;
    e.innerHTML = `${iconUrl ? `<img class="info-icon" src="${iconUrl}" alt="">` : ''}<div><b></b><p></p></div>`;
    (e.querySelector('b') as HTMLElement).textContent = title;
    (e.querySelector('p') as HTMLElement).textContent = text;
    e.classList.remove('hidden', 'pop');
    void e.offsetWidth;
    e.classList.add('pop');
    window.clearTimeout(this.infoTimer);
    this.infoTimer = window.setTimeout(() => this.hideInfo(), 5200);
  }

  hideInfo(): void {
    window.clearTimeout(this.infoTimer);
    this.infoEl?.classList.add('hidden');
  }

  /**
   * Short message under the top HUD. Messages that arrive together (a level-up, its chest and a feature unlock) share
   * one card, one line each. Phones show one card at a time and queue the rest; larger screens stack up to three.
   */
  toast(text: string, kind: ToastKind = 'info', ms = 2400): void {
    const now = performance.now();
    const last = this.toastList[this.toastList.length - 1];
    if (last && !last.out && now - last.born < TOAST_MERGE_MS && last.lines < TOAST_MAX_LINES) {
      el('span', 'toast-line', last.el).textContent = text;
      last.lines++;
      if (KIND_RANK[kind] > KIND_RANK[last.kind]) {
        last.el.classList.replace(last.kind, kind);
        last.kind = kind;
      }
      this.armToast(last, Math.max(ms, last.ms) + 600);
      return;
    }
    const max = isCompact() ? 1 : 3;
    if (this.toastList.filter((x) => !x.out).length >= max) {
      if (isCompact()) {
        // wait for the current card; keep only the newest few
        this.toastQueue.push({ text, kind, ms, at: now });
        if (this.toastQueue.length > 3) this.toastQueue.shift();
        return;
      }
      const first = this.toastList.find((x) => !x.out);
      if (first) this.dropToast(first);
    }
    const e = el('div', `toast ${kind}`, this.toasts);
    el('span', 'toast-line', e).textContent = text;
    const tt: ToastEntry = { el: e, kind, born: now, ms, lines: 1, timer: 0, out: false };
    this.toastList.push(tt);
    this.armToast(tt, ms);
  }

  private armToast(tt: ToastEntry, ms: number): void {
    tt.ms = ms;
    window.clearTimeout(tt.timer);
    tt.timer = window.setTimeout(() => this.dropToast(tt), ms);
  }

  private dropToast(tt: ToastEntry): void {
    if (tt.out) return;
    tt.out = true;
    window.clearTimeout(tt.timer);
    tt.el.classList.add('out');
    window.setTimeout(() => {
      tt.el.remove();
      const i = this.toastList.indexOf(tt);
      if (i >= 0) this.toastList.splice(i, 1);
    }, 350);
    // everything that waited comes up together (one card, merged lines)
    // (news older than a few seconds is dropped rather than shown late)
    const now = performance.now();
    const waiting = this.toastQueue.splice(0).filter((w) => now - w.at < TOAST_STALE_MS);
    if (waiting.length) window.setTimeout(() => waiting.forEach((w) => this.toast(w.text, w.kind, w.ms)), 360);
  }

  update(dt: number): void {
    if (this.shownCash !== this.targetCash) {
      const diff = this.targetCash - this.shownCash;
      const step = Math.max(1, Math.ceil(Math.abs(diff) * Math.min(1, dt * 10)));
      this.shownCash += Math.sign(diff) * Math.min(Math.abs(diff), step);
      this.cashText.textContent = formatCash(this.shownCash);
    }
  }

  static formatNumber = formatNumber;
}

function bounce(e: HTMLElement): void {
  e.classList.remove('bump');
  void e.offsetWidth;
  e.classList.add('bump');
}
