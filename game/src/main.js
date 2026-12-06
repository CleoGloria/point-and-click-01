// MUSEUM OF LOST HOURS — boot, input and the game loop. Clicking a hotspot
// walks Wren to it, then interacts; selecting an inventory item and clicking
// a hotspot uses the item there. Dialogue, journal, hints, dials, save /
// continue and the title / ending screens all route through here, while
// every puzzle rule lives in state.js.

import { HOTSPOTS, HINTS } from './data.js';
import { newState, interact, choose, turnDial, objectiveIndex, serialize, deserialize } from './state.js';
import { render, W, H, HUD_H, SCENE_B, TEXT_B, INV_X, INV_Y, SLOT, SLOT_GAP, BUTTONS, DIAL_BUTTONS, TITLE_BUTTONS, END_BUTTON } from './render.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const SAVE_KEY = 'museum-of-lost-hours-save-v1';

let s = newState();
const ui = {
  mouse: { x: 0, y: 0 }, hover: null, hoverItem: null, hoverChoice: -1, hoverButton: null,
  showHotspots: false, overlay: null, dialsOpen: false, walking: false,
  currentLine: null, queue: [], queueLength: 0, typeChars: 0, choicesReady: false,
  muted: false, hasSave: false,
};
try { ui.hasSave = !!localStorage.getItem(SAVE_KEY); } catch { ui.hasSave = false; }

const shotName = new URLSearchParams(location.search).get('shot');
const shotMode = !!shotName;
if (shotMode) stageShot(s, ui, shotName);

function save() {
  if (shotMode || s.phase !== 'play') return;
  try { localStorage.setItem(SAVE_KEY, serialize(s)); ui.hasSave = true; } catch { /* private mode */ }
}
function announce(text) { if (statusEl) statusEl.textContent = text; }

function queueLines(lines) {
  for (const line of lines || []) ui.queue.push(line);
  if (!ui.currentLine && ui.queue.length) nextLine();
  ui.queueLength = ui.queue.length;
}
function nextLine() {
  ui.currentLine = ui.queue.shift() || null;
  ui.typeChars = shotMode ? 9999 : 0;
  ui.queueLength = ui.queue.length;
  ui.choicesReady = !ui.currentLine && ui.queue.length === 0 && !!s.dialogue;
  if (ui.currentLine) announce(`${ui.currentLine.who} ${ui.currentLine.text}`);
}
function advanceText() {
  if (!ui.currentLine) { ui.choicesReady = !!s.dialogue; return false; }
  if (ui.typeChars < ui.currentLine.text.length) { ui.typeChars = 9999; return true; }
  nextLine();
  return true;
}

function applyResult(result, before) {
  if (!result) return;
  if (result.dials) ui.dialsOpen = true;
  if (s.room !== before.room) { ui.dialsOpen = false; sfx.door(); }
  if (s.banner && s.banner !== before.banner) { s.bannerAt = performance.now(); sfx.hour(); }
  else if (s.inventory.length > before.inv) sfx.pickup();
  else if (s.flags.lullabyPlayed && !before.lullaby) sfx.lullaby();
  else if (s.flags.catDistracted && !before.cat) sfx.squeak();
  else if (s.flags.vineCut && !before.vine) sfx.snip();
  else if (s.flags.glassOpen && !before.glass) sfx.unlock();
  if (s.phase === 'ending' && before.phase !== 'ending') {
    sfx.dawn();
    try { localStorage.removeItem(SAVE_KEY); ui.hasSave = false; } catch { /* ignore */ }
  }
  queueLines(result.lines);
  if (s.dialogue && !ui.currentLine && ui.queue.length === 0) ui.choicesReady = true;
  save();
}
const snapshot = () => ({
  room: s.room, inv: s.inventory.length, banner: s.banner, phase: s.phase,
  lullaby: !!s.flags.lullabyPlayed, cat: !!s.flags.catDistracted,
  vine: !!s.flags.vineCut, glass: !!s.flags.glassOpen,
});

function doInteract(hotspotId) {
  const before = snapshot();
  const result = interact(s, hotspotId);
  applyResult(result, before);
}

function useHint() {
  const idx = objectiveIndex(s);
  const tier = Math.min(2, s.hintTier[idx] || 0);
  if ((s.hintTier[idx] || 0) <= 2) s.hintsUsed++;
  s.hintTier[idx] = tier + 1;
  queueLines([{ who: `Hint ${tier + 1}/3`, text: HINTS[idx][tier] }]);
  sfx.click();
}

// ---------------- Input ----------------
function toScene(e) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2, oy = (rect.height - H * scale) / 2;
  return { x: (e.clientX - rect.left - ox) / scale, y: (e.clientY - rect.top - oy) / scale };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
function hotspotAt(p) {
  if (p.y < HUD_H || p.y > SCENE_B) return null;
  const list = HOTSPOTS[s.room] || [];
  // Smallest containing hotspot wins, so doors inside big regions still answer.
  let best = null;
  for (const hs of list) {
    if (inRect(p, hs) && (!best || hs.w * hs.h < best.w * best.h)) best = hs;
  }
  return best;
}
function itemAt(p) {
  if (p.y < INV_Y || p.y > INV_Y + SLOT) return null;
  const i = Math.floor((p.x - INV_X) / (SLOT + SLOT_GAP));
  if (i < 0 || i >= s.inventory.length) return null;
  if (p.x - INV_X - i * (SLOT + SLOT_GAP) > SLOT) return null;
  return s.inventory[i];
}
function choiceAt(p) {
  if (!s.dialogue || !ui.choicesReady) return -1;
  const choices = s.dialogue.choices;
  for (let i = 0; i < choices.length; i++) {
    const y = SCENE_B - 16 - (choices.length - i) * 46;
    if (inRect(p, { x: 330, y, w: 620, h: 40 })) return i;
  }
  return -1;
}

canvas.addEventListener('pointermove', (e) => {
  ui.mouse = toScene(e);
  ui.hover = s.phase === 'play' && !ui.overlay ? hotspotAt(ui.mouse) : null;
  ui.hoverItem = itemAt(ui.mouse);
  ui.hoverChoice = choiceAt(ui.mouse);
  ui.hoverButton = null;
  if (s.phase === 'title') {
    for (const b of TITLE_BUTTONS) if (inRect(ui.mouse, b)) ui.hoverButton = b.id;
  } else if (s.phase === 'ending' && inRect(ui.mouse, END_BUTTON)) ui.hoverButton = 'again';
  const clickable = ui.hover || ui.hoverItem || ui.hoverChoice >= 0 || ui.hoverButton
    || BUTTONS.some((b) => inRect(ui.mouse, b));
  canvas.style.cursor = clickable ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const p = toScene(e);
  ui.mouse = p;
  if (s.phase === 'title') {
    for (const b of TITLE_BUTTONS) {
      if (!inRect(p, b)) continue;
      if (b.id === 'start') {
        s = newState(); s.phase = 'play';
        ui.currentLine = null; ui.queue = [];
        queueLines([
          { who: '', text: 'Midnight. The Great Clock has stopped, and the museum is holding its breath.' },
          { who: 'Wren', text: 'Seven exhibits, seven stolen hours. Search the coat, talk to the portrait — and mind the cat.' },
        ]);
        sfx.unlock(); save();
      } else if (b.id === 'continue' && ui.hasSave) {
        try {
          const loaded = deserialize(localStorage.getItem(SAVE_KEY));
          if (loaded) { s = loaded; queueLines([{ who: 'Wren', text: 'Back on shift. The museum waited. It is good at waiting.' }]); }
        } catch { /* ignore */ }
      }
      return;
    }
    return;
  }
  if (s.phase === 'ending') {
    if (inRect(p, END_BUTTON)) {
      s = newState(); ui.currentLine = null; ui.queue = []; ui.dialsOpen = false;
      try { ui.hasSave = !!localStorage.getItem(SAVE_KEY); } catch { ui.hasSave = false; }
    }
    return;
  }
  // play phase
  if (ui.overlay === 'journal') { ui.overlay = null; return; }
  for (const b of BUTTONS) {
    if (!inRect(p, b)) continue;
    if (b.id === 'journal') ui.overlay = 'journal';
    else if (b.id === 'hint') useHint();
    else if (b.id === 'hotspots') ui.showHotspots = !ui.showHotspots;
    else if (b.id === 'mute') { ui.muted = toggleMute(); }
    sfx.click();
    return;
  }
  const ci = choiceAt(p);
  if (ci >= 0) {
    const before = snapshot();
    const result = choose(s, s.dialogue.choices[ci].id);
    ui.choicesReady = false;
    applyResult(result, before);
    sfx.click();
    return;
  }
  if (ui.dialsOpen && !s.flags.innerOpen) {
    for (const b of DIAL_BUTTONS) {
      if (inRect(p, b)) {
        const before = snapshot();
        applyResult(turnDial(s, b.i), before);
        sfx.dial();
        return;
      }
    }
  }
  const item = itemAt(p);
  if (item) {
    s.selected = s.selected === item ? null : item;
    sfx.click();
    return;
  }
  if (p.y >= SCENE_B) { advanceText(); return; }
  // Reading first: a click finishes / advances dialogue before walking.
  if (ui.currentLine && (ui.queue.length > 0 || ui.typeChars < ui.currentLine.text.length)) {
    advanceText();
    return;
  }
  if (s.dialogue) return; // choices are up; pick one
  ui.currentLine = null;
  const hs = hotspotAt(p);
  if (hs) {
    s.walkTarget = Math.max(60, Math.min(1220, hs.walkX));
    s.pending = hs.id;
    s.facing = s.walkTarget >= s.wrenX ? 1 : -1;
    if (Math.abs(s.walkTarget - s.wrenX) < 14) { s.pending = null; doInteract(hs.id); }
  } else if (p.y > HUD_H && p.y < SCENE_B) {
    s.walkTarget = Math.max(60, Math.min(1220, p.x));
    s.pending = null;
    s.facing = s.walkTarget >= s.wrenX ? 1 : -1;
  }
});

let spaceHeld = false;
window.addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') ui.showHotspots = true;
  else if (e.key === ' ') { spaceHeld = true; ui.showHotspots = true; advanceText(); e.preventDefault(); }
  else if (e.key === 'j' || e.key === 'J') ui.overlay = ui.overlay === 'journal' ? null : 'journal';
  else if (e.key === '?') useHint();
  else if (e.key === 'm' || e.key === 'M') { initAudio(); ui.muted = toggleMute(); }
  else if (e.key === 'Escape') { ui.overlay = null; s.selected = null; ui.dialsOpen = false; }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'h' || e.key === 'H') ui.showHotspots = false;
  if (e.key === ' ') { spaceHeld = false; ui.showHotspots = false; }
});

// ---------------- Loop ----------------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now(), frames = 0, stepAcc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = shotMode ? 12000 : now;
  if (s.phase === 'play' && !shotMode) {
    s.elapsed += dt;
    if (ui.currentLine && ui.typeChars < ui.currentLine.text.length) ui.typeChars += dt * 62;
    ui.walking = false;
    if (s.walkTarget !== null && s.walkTarget !== undefined) {
      const dx = s.walkTarget - s.wrenX;
      if (Math.abs(dx) < 6) {
        s.wrenX = s.walkTarget; s.walkTarget = null;
        if (s.pending) { const id = s.pending; s.pending = null; doInteract(id); }
      } else {
        s.facing = dx > 0 ? 1 : -1;
        s.wrenX += Math.sign(dx) * Math.min(Math.abs(dx), 360 * dt);
        ui.walking = true;
        stepAcc += dt;
        if (stepAcc > 0.34) { stepAcc = 0; sfx.step(); }
      }
    }
  }
  const rect = { width: window.innerWidth, height: window.innerHeight };
  const scale = Math.min(rect.width / W, rect.height / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0a0d1d';
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.translate((rect.width - W * scale) / 2, (rect.height - H * scale) / 2);
  ctx.scale(scale, scale);
  render(ctx, s, ui, t);
  frames++;
  if (shotMode && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: the headless playthrough drives the real state machine.
window.__game = {
  get state() { return s; },
  ui, interact: (id) => doInteract(id),
  choose: (id) => applyResult(choose(s, id), snapshot()),
  turnDial: (i) => applyResult(turnDial(s, i), snapshot()),
};
