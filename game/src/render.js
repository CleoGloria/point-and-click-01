// MUSEUM OF LOST HOURS — all art is drawn here, in canvas code: five
// painted rooms, Wren the night guard, HUD, inventory, title and endings.
// No images, no fonts, no network.

import { HOTSPOTS, ITEMS, ROOMS } from './data.js';
import { objectiveText, rankTitle } from './state.js';

export const W = 1280, H = 720;
export const HUD_H = 56, SCENE_B = 588, TEXT_B = 652;
export const INV_X = 14, INV_Y = 658, SLOT = 56, SLOT_GAP = 8;
export const BUTTONS = [
  { id: 'journal', label: 'Journal (J)', x: 852, y: 10, w: 118, h: 36 },
  { id: 'hint', label: 'Hint (?)', x: 978, y: 10, w: 88, h: 36 },
  { id: 'hotspots', label: 'Hotspots (H)', x: 1074, y: 10, w: 128, h: 36 },
  { id: 'mute', label: '♪ (M)', x: 1210, y: 10, w: 58, h: 36 },
];
export const DIAL_BUTTONS = [0, 1, 2].map((i) => ({ i, x: 470 + i * 130, y: 470, w: 110, h: 64 }));

const GOLD = '#f2c14e', CREAM = '#f7ead2', INK = '#141126', TEAL = '#7fd8c9';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  stops.forEach(([t, col]) => g.addColorStop(t, col));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, color, alpha = 0.35) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function text(c, str, x, y, size, color = CREAM, align = 'left', weight = '600', font = 'Georgia, serif') {
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(str, x, y);
}
function wrap(c, str, x, y, maxW, size, color = CREAM, lh = 24, weight = '500') {
  c.font = `${weight} ${size}px Georgia, serif`;
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) {
      c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(line.trim(), x, yy); yy += lh; line = '';
    }
    line += w + ' ';
  }
  if (line.trim()) { c.fillStyle = color; c.textAlign = 'left'; c.fillText(line.trim(), x, yy); yy += lh; }
  return yy;
}
// Deterministic pseudo-random for dust/stars (stable between frames/shots).
const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function dust(c, t, n = 46, color = 'rgba(247,234,210,') {
  for (let i = 0; i < n; i++) {
    const x = (rnd(i) * W + Math.sin(t * 0.0002 + i) * 14 + W) % W;
    const y = 70 + ((rnd(i + 99) * 500 + t * 0.008 * (0.4 + rnd(i + 7))) % 500);
    c.fillStyle = `${color}${0.10 + rnd(i + 3) * 0.22})`;
    c.beginPath(); c.arc(x, y, 1 + rnd(i + 5) * 1.8, 0, 7); c.fill();
  }
}
function floor(c, y, c1, c2) {
  grad(c, 0, y, W, SCENE_B - y, [[0, c1], [1, c2]]);
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 160, y); c.lineTo(i * 160 - 60, SCENE_B); c.stroke(); }
  c.fillStyle = 'rgba(242,193,78,0.5)'; c.fillRect(0, y, W, 3);
}
function clockFace(c, x, y, r, t, stopped = false, face = '#f7ead2') {
  c.fillStyle = '#3a2a18'; c.beginPath(); c.arc(x, y, r + 6, 0, 7); c.fill();
  c.fillStyle = face; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.strokeStyle = INK; c.lineWidth = i % 3 === 0 ? 4 : 2;
    c.beginPath();
    c.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82);
    c.lineTo(x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94);
    c.stroke();
  }
  const mins = stopped ? 0 : (t / 1000) % 60;
  const hrs = stopped ? 0 : ((t / 60000) % 12);
  const hand = (a, len, wdt) => {
    c.strokeStyle = INK; c.lineWidth = wdt; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y);
    c.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); c.stroke();
  };
  hand((hrs / 12) * Math.PI * 2, r * 0.52, 6);
  hand((mins / 60) * Math.PI * 2, r * 0.78, 4);
  c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill();
}
function archWindow(c, x, y, w, h, sky) {
  c.save();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  grad(c, x, y, w, h, sky);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(255,255,255,${0.35 + rnd(i + x) * 0.6})`;
    c.beginPath(); c.arc(x + rnd(i + x + 1) * w, y + rnd(i + x + 2) * h * 0.8, 1.4, 0, 7); c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(242,193,78,0.75)'; c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.stroke();
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
}

// ---------------- Rooms ----------------
function paintLobby(c, s, t) {
  grad(c, 0, HUD_H, W, SCENE_B - HUD_H, [[0, '#241b3d'], [0.7, '#322452'], [1, '#1c1531']]);
  archWindow(c, 500, 66, 280, 250, [[0, '#0d1230'], [1, '#2b3a6e']]);
  glow(c, 640, 150, 190, '#8fb7ff', 0.22);
  clockFace(c, 640, 128, 46, t, true); // the stopped Great Clock, through the arch
  text(c, 'THE GREAT CLOCK — STOPPED AT MIDNIGHT', 640, 196, 15, GOLD, 'center', '700');
  // pillars
  for (const x of [250, 960]) {
    grad(c, x, 90, 44, 420, [[0, '#4a3a6e'], [1, '#2c2148']]);
    c.fillStyle = GOLD; c.fillRect(x - 4, 90, 52, 10); c.fillRect(x - 4, 496, 52, 12);
  }
  floor(c, 508, '#3d2c55', '#241a3d');
  // rug with hourglass
  c.fillStyle = '#5e2440'; rr(c, 430, 512, 420, 42, 8); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; rr(c, 438, 518, 404, 30, 6); c.stroke();
  c.fillStyle = GOLD;
  c.beginPath(); c.moveTo(620, 520); c.lineTo(660, 520); c.lineTo(640, 534); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(620, 548); c.lineTo(660, 548); c.lineTo(640, 534); c.closePath(); c.fill();
  // coat stand + coat
  c.strokeStyle = '#2a1c10'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(138, 440); c.lineTo(138, 252); c.stroke();
  c.fillStyle = s.flags.coatSearched ? '#4c5a78' : '#5a6c94';
  c.beginPath(); c.moveTo(106, 262); c.quadraticCurveTo(138, 238, 170, 262);
  c.lineTo(182, 430); c.quadraticCurveTo(138, 446, 94, 430); c.closePath(); c.fill();
  c.fillStyle = GOLD; [300, 340, 380].forEach((y) => { c.beginPath(); c.arc(138, y, 4, 0, 7); c.fill(); });
  if (!s.flags.coatSearched) glow(c, 138, 350, 70, '#f2c14e', 0.20);
  // umbrella stand
  c.fillStyle = '#3a2a18'; rr(c, 84, 440, 28, 72, 5); c.fill();
  c.strokeStyle = '#8a5aa0'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(94, 446); c.lineTo(86, 392); c.stroke();
  c.strokeStyle = TEAL; c.beginPath(); c.moveTo(104, 446); c.lineTo(112, 398); c.stroke();
  // portrait of E. Vane
  c.fillStyle = '#6b4a1e'; rr(c, 296, 126, 158, 218, 8); c.fill();
  grad(c, 308, 138, 134, 194, [[0, '#3d2b52'], [1, '#191030']]);
  c.fillStyle = '#e8c39a'; c.beginPath(); c.arc(375, 206, 34, 0, 7); c.fill(); // face
  c.fillStyle = '#d9d3e8'; c.beginPath(); c.arc(375, 182, 38, Math.PI, 0); c.fill(); // hair
  c.fillRect(337, 182, 14, 66); c.fillRect(399, 182, 14, 66);
  const look = Math.max(-4, Math.min(4, (s.wrenX - 375) / 90));
  c.fillStyle = INK;
  c.beginPath(); c.arc(362 + look, 204, 4, 0, 7); c.arc(388 + look, 204, 4, 0, 7); c.fill();
  c.strokeStyle = '#8a4a5a'; c.lineWidth = 3;
  c.beginPath(); c.arc(375, 222, 12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.fillStyle = '#274b5e'; c.beginPath();
  c.moveTo(330, 332); c.quadraticCurveTo(375, 252, 420, 332); c.closePath(); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.arc(375, 272, 7, 0, 7); c.fill();
  c.fillStyle = '#241a3d'; rr(c, 330, 316, 90, 20, 4); c.fill();
  text(c, s.flags.portraitNamed ? 'E. VANE · FOUNDER' : '? ? ? · FOUNDER', 375, 327, 12, GOLD, 'center', '700');
  // plaque
  c.fillStyle = '#8a6a2e'; rr(c, 202, 382, 76, 86, 5); c.fill();
  c.fillStyle = 'rgba(20,17,38,0.55)';
  [400, 418, 436].forEach((y, i) => c.fillRect(214, y, 52 - i * 10, 5));
  // phonograph
  c.fillStyle = '#5a3a1c'; rr(c, 556, 420, 118, 58, 6); c.fill();
  c.fillStyle = '#191919'; c.beginPath(); c.ellipse(615, 420, 52, 14, 0, 0, 7); c.fill();
  c.strokeStyle = '#c9962e'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(648, 416); c.quadraticCurveTo(690, 380, 676, 332); c.stroke();
  const horn = c.createRadialGradient(668, 322, 4, 668, 322, 52);
  horn.addColorStop(0, '#ffe9a8'); horn.addColorStop(1, '#a8741c');
  c.fillStyle = horn; c.beginPath(); c.ellipse(668, 322, 54, 40, -0.4, 0, 7); c.fill();
  c.fillStyle = '#6b4a1e'; c.beginPath(); c.ellipse(668, 322, 30, 21, -0.4, 0, 7); c.fill();
  if (s.flags.lullabyPlayed) glow(c, 668, 322, 90, '#f2c14e', 0.25 + Math.sin(t * 0.004) * 0.08);
  // cat statue
  const catX = s.flags.catDistracted ? 880 : 820, catY = 470;
  c.fillStyle = '#3a3350'; rr(c, catX - 62, 486, 124, 24, 4); c.fill(); // plinth
  c.fillStyle = '#b9b3cc';
  c.beginPath(); c.ellipse(catX, catY, 52, 30, 0, 0, 7); c.fill(); // body
  c.beginPath(); c.arc(catX + 44, catY - 30, 24, 0, 7); c.fill(); // head
  c.beginPath(); c.moveTo(catX + 28, catY - 48); c.lineTo(catX + 34, catY - 70); c.lineTo(catX + 46, catY - 50); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(catX + 48, catY - 50); c.lineTo(catX + 60, catY - 68); c.lineTo(catX + 64, catY - 44); c.closePath(); c.fill();
  c.strokeStyle = '#b9b3cc'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(catX - 48, catY - 6);
  c.quadraticCurveTo(catX - 84, catY - 44, catX - 62, catY - 74 + Math.sin(t * 0.002) * 5); c.stroke();
  c.fillStyle = '#ffd34e';
  c.beginPath(); c.arc(catX + 38, catY - 32, 4.5, 0, 7); c.arc(catX + 54, catY - 32, 4.5, 0, 7); c.fill();
  if (!s.flags.catDistracted) glow(c, catX + 46, catY - 32, 44, '#ffd34e', 0.16);
  // fountain
  c.fillStyle = '#46607e'; c.beginPath(); c.ellipse(1015, 486, 88, 26, 0, 0, 7); c.fill();
  c.fillStyle = '#9fd8ff'; c.beginPath(); c.ellipse(1015, 478, 78, 19, 0, 0, 7); c.fill();
  c.fillStyle = '#46607e'; c.fillRect(1004, 396, 22, 80);
  c.beginPath(); c.ellipse(1015, 398, 40, 12, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(159,216,255,0.85)'; c.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(1015, 384);
    c.quadraticCurveTo(1015 + i * 26, 420 + Math.sin(t * 0.006 + i) * 4, 1015 + i * 34, 476); c.stroke();
  }
  glow(c, 1015, 440, 110, '#9fd8ff', 0.18);
  // ticket window + desk + stairs hint
  c.fillStyle = '#2c2148'; rr(c, 1084, 194, 142, 146, 8); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; rr(c, 1084, 194, 142, 146, 8); c.stroke();
  text(c, 'TICKETS', 1155, 222, 19, GOLD, 'center', '700');
  text(c, '1 hour · exact', 1155, 252, 15, CREAM, 'center');
  text(c, 'change only', 1155, 274, 15, CREAM, 'center');
  c.fillStyle = '#5a3a1c'; rr(c, 1124, 438, 126, 62, 5); c.fill();
  c.fillStyle = CREAM; rr(c, 1150, 424, 58, 20, 3); c.fill();
  glow(c, 1179, 420, 52, '#f2c14e', 0.18);
  // doors
  door(c, 14, 430, 66, 130, '#1e4632', s.flags.glassOpen ? 'GLASSHOUSE' : '🔒 GLASS');
  door(c, 1196, 430, 70, 130, '#4a2c14', 'CLOCKS →');
  text(c, 'OBSERVATORY ↑', 1196, 118, 15, TEAL, 'center', '700');
  dust(c, t);
}
function door(c, x, y, w, h, color, label) {
  c.fillStyle = color; rr(c, x, y, w, h, 8); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; rr(c, x, y, w, h, 8); c.stroke();
  c.fillStyle = GOLD; c.beginPath(); c.arc(x + w - 14, y + h / 2, 5, 0, 7); c.fill();
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(-Math.PI / 2);
  text(c, label, 0, 0, 14, CREAM, 'center', '700'); c.restore();
}

function paintClocks(c, s, t) {
  grad(c, 0, HUD_H, W, SCENE_B - HUD_H, [[0, '#2b1c14'], [0.7, '#3d2818'], [1, '#20140c']]);
  floor(c, 508, '#4a3018', '#2b1c0e');
  glow(c, 640, 200, 420, '#ffb45e', 0.10);
  // grandfather clock
  c.fillStyle = '#5a3a1c'; rr(c, 128, 112, 134, 398, 10); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; rr(c, 128, 112, 134, 398, 10); c.stroke();
  clockFace(c, 195, 188, 50, t, !s.flags.grandfatherWoke);
  c.fillStyle = 'rgba(159,216,255,0.16)'; rr(c, 152, 262, 86, 190, 6); c.fill();
  const swing = s.flags.grandfatherWoke ? Math.sin(t * 0.0032) * 0.42 : 0.06;
  c.strokeStyle = GOLD; c.lineWidth = 5;
  c.beginPath(); c.moveTo(195, 268);
  c.lineTo(195 + Math.sin(swing) * 150, 268 + Math.cos(swing) * 150); c.stroke();
  c.fillStyle = GOLD; c.beginPath();
  c.arc(195 + Math.sin(swing) * 158, 268 + Math.cos(swing) * 158, 21, 0, 7); c.fill();
  if (s.flags.grandfatherWoke) glow(c, 195, 330, 120, '#f2c14e', 0.16);
  // hourglass case
  c.fillStyle = 'rgba(159,216,255,0.14)'; rr(c, 304, 204, 102, 182, 8); c.fill();
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 4; rr(c, 304, 204, 102, 182, 8); c.stroke();
  c.fillStyle = GOLD;
  c.beginPath(); c.moveTo(330, 232); c.lineTo(380, 232); c.lineTo(355, 292); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(330, 352); c.lineTo(380, 352); c.lineTo(355, 292); c.closePath(); c.fill();
  // toy box
  c.fillStyle = '#6e2f3a'; rr(c, 334, 444, 142, 66, 7); c.fill();
  c.fillStyle = '#8a4250'; rr(c, 326, 430, 158, 24, 7); c.fill();
  text(c, 'CLOCKWORK TOYS', 405, 486, 14, CREAM, 'center', '700');
  if (!s.flags.mouseTaken) { // mouse peeking
    c.fillStyle = '#c9c2d8'; c.beginPath(); c.ellipse(405, 426, 20, 12, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(392, 416, 7, 0, 7); c.arc(416, 416, 7, 0, 7); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(398, 424, 2.5, 0, 7); c.arc(412, 424, 2.5, 0, 7); c.fill();
  }
  // cuckoo
  c.fillStyle = '#5a3a1c';
  c.beginPath(); c.moveTo(520, 210); c.lineTo(585, 128); c.lineTo(650, 210); c.closePath(); c.fill();
  rr(c, 532, 204, 106, 104, 6); c.fill();
  clockFace(c, 585, 256, 34, t, false);
  c.fillStyle = TEAL; c.beginPath(); c.arc(585, 186, 13, 0, 7); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.moveTo(596, 186); c.lineTo(610, 190); c.lineTo(596, 194); c.closePath(); c.fill();
  // wall of small clocks
  for (let i = 0; i < 8; i++) {
    const x = 742 + (i % 4) * 76, y = 152 + Math.floor(i / 4) * 92;
    clockFace(c, x, y, 30, t + i * 47000, i % 3 === 0, i % 2 ? '#f7ead2' : '#d8ecff');
  }
  // alarm shelf
  c.fillStyle = '#4a3018'; c.fillRect(1018, 244, 206, 10);
  for (let i = 0; i < 3; i++) clockFace(c, 1062 + i * 68, 206, 27, t + i * 90000, true, '#ffe3ec');
  // metronome + sundial + handless clock
  c.fillStyle = '#6e2f3a';
  c.beginPath(); c.moveTo(1062, 450); c.lineTo(1085, 332); c.lineTo(1108, 450); c.closePath(); c.fill();
  const mSwing = s.flags.metronomeOn ? Math.sin(t * 0.006) * 0.5 : 0.2;
  c.strokeStyle = GOLD; c.lineWidth = 4;
  c.beginPath(); c.moveTo(1085, 438); c.lineTo(1085 + Math.sin(mSwing) * 92, 438 - Math.cos(mSwing) * 92); c.stroke();
  c.fillStyle = '#8a8f9e'; c.beginPath(); c.ellipse(950, 478, 66, 22, 0, 0, 7); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.moveTo(950, 478); c.lineTo(950, 428); c.lineTo(982, 478); c.closePath(); c.fill();
  clockFace(c, 815, 404, 48, t, true, '#e8e2f2');
  c.fillStyle = '#e8e2f2'; c.beginPath(); c.arc(815, 404, 40, 0, 7); c.fill();
  text(c, 'no hands · perfect time', 815, 470, 13, CREAM, 'center');
  // pendulum pit
  c.fillStyle = '#140c06'; rr(c, 500, 486, 230, 46, 8); c.fill();
  c.strokeStyle = 'rgba(242,193,78,0.5)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(524 + i * 32, 486); c.lineTo(524 + i * 32, 532); c.stroke(); }
  // vine door (right)
  door(c, 1158, 306, 104, 234, '#33241a', s.flags.vineCut ? 'VAULT →' : 'VINE DOOR');
  if (!s.flags.vineCut) vineTangle(c, 1210, 420, t);
  door(c, 14, 430, 66, 130, '#322452', '← LOBBY');
  // ledgers
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#6e2f3a', '#274b5e', '#3d5a2e', '#5a3a6e'][i];
    rr(c, 44, 170 + i * 46, 52, 40, 4); c.fill();
  }
  dust(c, t, 34, 'rgba(255,214,150,');
}
function vineTangle(c, x, y, t) {
  c.strokeStyle = '#2e7d4f'; c.lineWidth = 9; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(x - 60, y - 110 + i * 52);
    c.bezierCurveTo(x - 10, y - 140 + i * 52, x + 16, y - 60 + i * 52, x + 62, y - 96 + i * 52);
    c.stroke();
  }
  c.fillStyle = '#57b877';
  for (let i = 0; i < 14; i++) {
    const lx = x - 54 + rnd(i + 40) * 112, ly = y - 118 + rnd(i + 60) * 230;
    c.beginPath(); c.ellipse(lx, ly, 13, 7, rnd(i) * 3, 0, 7); c.fill();
  }
}

function paintGlasshouse(c, s, t) {
  grad(c, 0, HUD_H, W, SCENE_B - HUD_H, [[0, '#0d2b33'], [0.65, '#14402f'], [1, '#0a241c']]);
  // glass panes + dome
  c.strokeStyle = 'rgba(159,216,255,0.28)'; c.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 160, HUD_H); c.lineTo(i * 160 - 40, 508); c.stroke(); }
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 130 + i * 110); c.lineTo(W, 100 + i * 110); c.stroke(); }
  archWindow(c, 520, 60, 240, 150, [[0, '#0d1230'], [1, '#274b5e']]);
  glow(c, 640, 300, 380, '#7fd8a9', 0.10);
  floor(c, 508, '#1e4a33', '#0f2c1e');
  // backwards tree
  c.strokeStyle = '#3a2a18'; c.lineWidth = 16; c.lineCap = 'round';
  c.beginPath(); c.moveTo(220, 110); c.quadraticCurveTo(200, 260, 226, 400); c.stroke();
  c.lineWidth = 8;
  c.beginPath(); c.moveTo(214, 200); c.quadraticCurveTo(150, 260, 128, 340); c.stroke();
  c.beginPath(); c.moveTo(220, 240); c.quadraticCurveTo(290, 300, 306, 380); c.stroke();
  c.fillStyle = '#2e7d4f';
  for (let i = 0; i < 16; i++) {
    const x = 110 + rnd(i + 11) * 230, y = 320 + rnd(i + 21) * 110;
    c.beginPath(); c.ellipse(x, y, 26, 15, rnd(i) * 3, 0, 7); c.fill();
  }
  c.fillStyle = '#d94f4f';
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(130 + rnd(i + 31) * 200, 330 + rnd(i + 41) * 90, 7, 0, 7); c.fill(); }
  // seed cabinet
  c.fillStyle = '#5a3a1c'; rr(c, 356, 214, 118, 162, 6); c.fill();
  for (let r = 0; r < 4; r++) for (let col = 0; col < 3; col++) {
    c.fillStyle = r % 2 ? '#6e4a24' : '#7d5628';
    rr(c, 364 + col * 36, 222 + r * 38, 30, 30, 3); c.fill();
    c.fillStyle = GOLD; c.beginPath(); c.arc(379 + col * 36, 237 + r * 38, 3, 0, 7); c.fill();
  }
  text(c, 'SEEDS', 415, 392, 13, GOLD, 'center', '700');
  // moonflower — the focal point
  const fx = 630, fy = 380, bloomed = s.flags.flowerBloomed;
  c.strokeStyle = '#2e7d4f'; c.lineWidth = 13;
  c.beginPath(); c.moveTo(fx, 510); c.quadraticCurveTo(fx - 24, 440, fx, fy + 40); c.stroke();
  c.fillStyle = '#2e7d4f';
  c.beginPath(); c.ellipse(fx - 62, 470, 46, 17, -0.5, 0, 7); c.fill();
  c.beginPath(); c.ellipse(fx + 62, 486, 46, 17, 0.5, 0, 7); c.fill();
  if (bloomed) glow(c, fx, fy - 30, 230, '#ffe9a8', 0.4);
  const petalRing = (n, dist, rx, ry, rot, c0, c1) => {
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      const px = fx + Math.cos(a) * dist, py = fy - 30 + Math.sin(a) * dist * 0.92;
      const g = c.createRadialGradient(fx, fy - 30, 4, px, py, dist + rx);
      g.addColorStop(0, c0); g.addColorStop(1, c1);
      c.fillStyle = g;
      c.beginPath(); c.ellipse(px, py, rx, ry, a, 0, 7); c.fill();
    }
  };
  if (bloomed) {
    petalRing(9, 74, 62, 34, -Math.PI / 2, '#fff6d8', '#e88ab0');
    petalRing(7, 40, 46, 26, -Math.PI / 2 + 0.45, '#fffdf0', '#f2b8d0');
  } else {
    petalRing(6, 26, 30, 58, -Math.PI / 2, '#cdb8e8', '#7a5aa0');
  }
  c.fillStyle = bloomed ? '#ffd34e' : '#5a4480';
  c.beginPath(); c.arc(fx, fy - 30, bloomed ? 27 : 22, 0, 7); c.fill();
  if (bloomed) {
    c.fillStyle = '#fff6d8';
    for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(fx + Math.cos(i) * 20, fy - 30 + Math.sin(i * 2.4) * 16, 4, 0, 7); c.fill(); }
    text(c, '✦ THE MOONFLOWER, OPEN ✦', fx, fy - 168, 17, '#ffe9a8', 'center', '700');
  } else {
    text(c, 'the moonflower, shut tight', fx, fy - 168, 16, '#cdb8e8', 'center', '600');
  }
  // watering can spot / pots / bench
  if (!s.flags.canTaken) drawItemIcon(c, 'can', 205, 472, 62);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = '#a85a38';
    c.beginPath(); c.moveTo(322 + i * 58, 470); c.lineTo(366 + i * 58, 470);
    c.lineTo(358 + i * 58, 512); c.lineTo(330 + i * 58, 512); c.closePath(); c.fill();
    c.fillStyle = '#57b877'; c.beginPath(); c.ellipse(344 + i * 58, 462, 20, 11, 0, 0, 7); c.fill();
  }
  text(c, '1889 · 1904 · last Tue', 390, 532, 13, CREAM, 'center');
  c.fillStyle = '#5a3a1c'; rr(c, 660, 476, 190, 16, 5); c.fill();
  c.fillRect(678, 492, 14, 26); c.fillRect(818, 492, 14, 26);
  // firefly jars
  c.fillStyle = '#4a3018'; c.fillRect(858, 282, 156, 10);
  for (let j = 0; j < 3; j++) {
    const jx = 888 + j * 52;
    c.fillStyle = 'rgba(159,216,255,0.20)'; rr(c, jx - 19, 224, 38, 58, 9); c.fill();
    c.strokeStyle = 'rgba(247,234,210,0.6)'; c.lineWidth = 2; rr(c, jx - 19, 224, 38, 58, 9); c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.0016 + i * 1.7 + j * 2.1;
      c.fillStyle = `rgba(255,211,78,${0.55 + Math.sin(t * 0.005 + i * 2) * 0.4})`;
      c.beginPath(); c.arc(jx + Math.cos(a) * 11, 252 + Math.sin(a * 1.3) * 17, 3, 0, 7); c.fill();
    }
  }
  // clockwork orchid
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(955, 510); c.quadraticCurveTo(940, 450, 955, 420); c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.00012;
    c.fillStyle = '#c9962e';
    c.beginPath(); c.ellipse(955 + Math.cos(a) * 30, 404 + Math.sin(a) * 30, 24, 12, a, 0, 7); c.fill();
  }
  c.fillStyle = '#ffd34e'; c.beginPath(); c.arc(955, 404, 13, 0, 7); c.fill();
  // great vine (right wall)
  c.fillStyle = '#274b3a'; rr(c, 1046, 120, 100, 388, 10); c.fill();
  c.strokeStyle = 'rgba(159,216,255,0.35)'; c.lineWidth = 3; rr(c, 1046, 120, 100, 388, 10); c.stroke();
  if (!s.flags.vineCut) vineTangle(c, 1096, 300, t);
  else {
    c.strokeStyle = '#2e7d4f'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(1030, 500); c.quadraticCurveTo(1070, 400, 1052, 320); c.stroke();
    text(c, 'cut clean ✂', 1096, 280, 15, TEAL, 'center', '700');
  }
  // pond + snail
  c.fillStyle = '#0a1a2e'; c.beginPath(); c.ellipse(200, 536, 170, 26, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(247,234,210,0.85)'; c.beginPath(); c.arc(150, 532, 11, 0, 7); c.fill();
  c.fillStyle = '#0a1a2e'; c.beginPath(); c.arc(157, 528, 10, 0, 7); c.fill();
  const snailX = 500 + (t * 0.004) % 60;
  c.fillStyle = '#c9a86a'; c.beginPath(); c.ellipse(snailX, 512, 26, 10, 0, 0, 7); c.fill();
  c.fillStyle = '#8a5aa0'; c.beginPath(); c.arc(snailX - 8, 498, 16, 0, 7); c.fill();
  c.strokeStyle = '#c9a86a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(snailX + 22, 506); c.lineTo(snailX + 30, 488); c.stroke();
  door(c, 1196, 430, 70, 130, '#322452', 'LOBBY →');
  // fireflies
  for (let i = 0; i < 22; i++) {
    const x = (rnd(i + 70) * W + Math.sin(t * 0.0007 + i * 2) * 30 + W) % W;
    const y = 150 + rnd(i + 80) * 340 + Math.cos(t * 0.0009 + i) * 16;
    c.fillStyle = `rgba(255,211,78,${0.25 + Math.abs(Math.sin(t * 0.003 + i * 1.4)) * 0.6})`;
    c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
  }
  dust(c, t, 26, 'rgba(190,255,210,');
}

function paintObservatory(c, s, t) {
  grad(c, 0, HUD_H, W, SCENE_B - HUD_H, [[0, '#0a1030'], [0.7, '#16204d'], [1, '#0c1433']]);
  // dome slit with stars + Hourglass constellation
  c.save();
  c.beginPath(); c.moveTo(470, 56); c.lineTo(810, 56); c.lineTo(760, 250); c.lineTo(520, 250); c.closePath(); c.clip();
  grad(c, 470, 56, 340, 200, [[0, '#05081f'], [1, '#1b2a63']]);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(255,255,255,${0.3 + rnd(i) * 0.7})`;
    c.beginPath(); c.arc(480 + rnd(i + 1) * 320, 60 + rnd(i + 2) * 180, 1.5, 0, 7); c.fill();
  }
  const stars = [[590, 92], [690, 92], [640, 140], [596, 196], [684, 196], [612, 224], [668, 224]];
  c.strokeStyle = 'rgba(242,193,78,0.65)'; c.lineWidth = 2;
  c.beginPath(); stars.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
  stars.forEach(([x, y], i) => {
    const tw = 3.4 + Math.sin(t * 0.004 + i * 1.8) * 1.4;
    glow(c, x, y, 26, '#f2c14e', 0.5);
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x, y, tw, 0, 7); c.fill();
  });
  c.restore();
  text(c, 'THE HOURGLASS · 7 STARS', 640, 268, 15, GOLD, 'center', '700');
  floor(c, 508, '#232c57', '#141b3d');
  // chalkboard
  c.fillStyle = '#1e3a2e'; rr(c, 254, 134, 212, 142, 6); c.fill();
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 5; rr(c, 254, 134, 212, 142, 6); c.stroke();
  text(c, '60 min = 1 hour', 360, 168, 18, '#e8f2e8', 'center');
  text(c, '1 hour = 1 exhibit', 360, 198, 18, '#e8f2e8', 'center');
  text(c, '7 exhibits = DAWN', 360, 230, 19, '#ffe9a8', 'center', '700');
  // dome wheel
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 9;
  c.beginPath(); c.arc(145, 214, 52, 0, 7); c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    c.beginPath(); c.moveTo(145, 214); c.lineTo(145 + Math.cos(a) * 52, 214 + Math.sin(a) * 52); c.stroke();
  }
  // orrery
  c.fillStyle = '#5a3a1c'; rr(c, 150, 462, 170, 44, 6); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.arc(235, 396, 17, 0, 7); c.fill();
  glow(c, 235, 396, 60, '#f2c14e', 0.35);
  [[52, '#7fd8c9', 0.0011], [82, '#e88ab0', 0.0007], [112, '#9fd8ff', 0.00045]].forEach(([r, col, sp], i) => {
    c.strokeStyle = 'rgba(247,234,210,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(235, 396, r, r * 0.42, 0, 0, 7); c.stroke();
    const a = t * sp + i * 2.2;
    c.fillStyle = col; c.beginPath();
    c.arc(235 + Math.cos(a) * r, 396 + Math.sin(a) * r * 0.42, 9 - i, 0, 7); c.fill();
  });
  // telescope — focal point
  c.strokeStyle = '#3a2a18'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(620, 420); c.lineTo(540, 516); c.stroke();
  c.beginPath(); c.moveTo(620, 420); c.lineTo(706, 516); c.stroke();
  c.beginPath(); c.moveTo(620, 420); c.lineTo(622, 516); c.stroke();
  c.save(); c.translate(620, 400); c.rotate(-0.62);
  const tube = c.createLinearGradient(0, -34, 0, 34);
  tube.addColorStop(0, '#e8b85e'); tube.addColorStop(0.5, '#a8741c'); tube.addColorStop(1, '#6b4a1e');
  c.fillStyle = tube; rr(c, -190, -32, 380, 64, 26); c.fill();
  c.fillStyle = '#8a5a1c'; rr(c, -120, -38, 26, 76, 8); c.fill(); rr(c, 60, -38, 26, 76, 8); c.fill();
  c.fillStyle = '#bfe6ff'; c.beginPath(); c.ellipse(188, 0, 14, 30, 0, 0, 7); c.fill();
  c.fillStyle = '#3a2a18'; rr(c, -228, -13, 42, 26, 8); c.fill();
  c.restore();
  if (s.flags.telescopeAligned) {
    glow(c, 760, 268, 130, '#ffe9a8', 0.35);
    text(c, '✦ ALIGNED: 4 – 1 – 7 ✦', 620, 512, 18, '#ffe9a8', 'center', '700');
  }
  // moth librarian
  const mx = 1024, my = 320 + Math.sin(t * 0.0022) * 9;
  glow(c, mx, my, 120, s.flags.mothTraded ? '#9fd8ff' : '#cdb8e8', 0.28);
  const flap = Math.sin(t * 0.012) * 0.35;
  c.fillStyle = 'rgba(216,196,240,0.92)';
  for (const dir of [-1, 1]) {
    c.save(); c.translate(mx, my - 16); c.rotate(dir * (0.55 + flap));
    c.beginPath(); c.ellipse(dir * 58, 0, 62, 30, dir * 0.4, 0, 7); c.fill();
    c.beginPath(); c.ellipse(dir * 44, 34, 44, 21, dir * 0.9, 0, 7); c.fill();
    c.restore();
    c.fillStyle = 'rgba(122,90,160,0.8)';
    c.beginPath(); c.arc(mx + dir * 74, my - 34, 11, 0, 7); c.fill();
    c.fillStyle = 'rgba(216,196,240,0.92)';
  }
  c.fillStyle = '#e8dcc8'; c.beginPath(); c.ellipse(mx, my + 26, 27, 46, 0, 0, 7); c.fill();
  c.fillStyle = '#f2e2c8'; c.beginPath(); c.arc(mx, my - 28, 24, 0, 7); c.fill();
  c.strokeStyle = '#5a4480'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(mx - 8, my - 48); c.quadraticCurveTo(mx - 30, my - 76, mx - 42, my - 70); c.stroke();
  c.beginPath(); c.moveTo(mx + 8, my - 48); c.quadraticCurveTo(mx + 30, my - 76, mx + 42, my - 70); c.stroke();
  c.strokeStyle = GOLD; c.lineWidth = 3;
  c.beginPath(); c.arc(mx - 10, my - 28, 10, 0, 7); c.stroke();
  c.beginPath(); c.arc(mx + 10, my - 28, 10, 0, 7); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(mx - 10, my - 28, 3.4, 0, 7); c.arc(mx + 10, my - 28, 3.4, 0, 7); c.fill();
  c.strokeStyle = '#8a4a5a'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(mx, my - 16, 7, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.fillStyle = '#6e2f3a'; rr(c, mx - 30, my + 34, 60, 42, 4); c.fill(); // her book
  c.fillStyle = CREAM; rr(c, mx - 25, my + 38, 50, 34, 3); c.fill();
  text(c, 'Madame Moth', mx, my + 104, 15, '#e8d8ff', 'center', '700');
  if (s.flags.mothTraded) drawItemIcon(c, 'lantern', mx + 84, my + 62, 44);
  // star atlases shelf + comet jar + moon basin + globe
  for (let i = 0; i < 5; i++) {
    c.fillStyle = ['#274b5e', '#6e2f3a', '#3d5a2e', '#5a3a6e', '#8a6a2e'][i];
    rr(c, 1128 + i * 26, 380, 22, 122, 3); c.fill();
  }
  c.fillStyle = 'rgba(159,216,255,0.20)'; rr(c, 1058, 146, 74, 96, 12); c.fill();
  c.strokeStyle = 'rgba(247,234,210,0.6)'; c.lineWidth = 2; rr(c, 1058, 146, 74, 96, 12); c.stroke();
  glow(c, 1095, 190, 52, '#9fd8ff', 0.5);
  c.fillStyle = '#e8f6ff'; c.beginPath(); c.arc(1078, 206, 9, 0, 7); c.fill();
  c.strokeStyle = 'rgba(159,216,255,0.8)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(1084, 200); c.quadraticCurveTo(1110, 176, 1122, 156); c.stroke();
  c.fillStyle = '#46607e'; c.beginPath(); c.ellipse(912, 492, 84, 24, 0, 0, 7); c.fill();
  c.fillStyle = '#cfe8ff'; c.beginPath(); c.ellipse(912, 484, 74, 17, 0, 0, 7); c.fill();
  glow(c, 912, 478, 90, '#9fd8ff', 0.22);
  c.fillStyle = '#1b2a63'; c.beginPath(); c.arc(752, 468, 42, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(752, 468, 42, 0, 7); c.stroke();
  c.fillStyle = '#ffe9a8';
  for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(752 + (rnd(i + 5) - 0.5) * 64, 468 + (rnd(i + 9) - 0.5) * 64, 2, 0, 7); c.fill(); }
  door(c, 1196, 430, 70, 130, '#322452', 'LOBBY ↓');
  dust(c, t, 30, 'rgba(190,214,255,');
}

function paintVault(c, s, t) {
  grad(c, 0, HUD_H, W, SCENE_B - HUD_H, [[0, '#1c1408'], [0.7, '#2e2110'], [1, '#171006']]);
  glow(c, 640, 280, 460, '#ffb45e', 0.13);
  floor(c, 508, '#3d2c14', '#241a0a');
  // floor dial
  c.strokeStyle = 'rgba(242,193,78,0.55)'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(640, 540, 190, 34, 0, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(640 + Math.cos(a) * 168, 540 + Math.sin(a) * 29);
    c.lineTo(640 + Math.cos(a) * 188, 540 + Math.sin(a) * 33);
    c.stroke();
  }
  // inner vault door with 3 dials (left)
  c.fillStyle = '#4a3a20'; c.beginPath(); c.arc(170, 360, 128, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.arc(170, 360, 128, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(242,193,78,0.4)'; c.lineWidth = 3; c.beginPath(); c.arc(170, 360, 104, 0, 7); c.stroke();
  text(c, s.flags.innerOpen ? 'INNER VAULT · OPEN' : 'COUNT THE FALLING SAND', 170, 252, 15, GOLD, 'center', '700');
  s.dials.forEach((d, i) => {
    const x = 104 + i * 66, y = 356;
    c.fillStyle = '#191126'; c.beginPath(); c.arc(x, y, 29, 0, 7); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 29, 0, 7); c.stroke();
    text(c, String(d), x, y + 1, 34, '#ffe9a8', 'center', '700');
    text(c, '▲', x, y - 44, 14, TEAL, 'center', '700');
  });
  if (s.flags.innerOpen && !s.flags.crankTaken) drawItemIcon(c, 'crank', 170, 448, 54);
  // speaking tube + spare hands + ledger
  c.strokeStyle = '#c9962e'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(356, 510); c.quadraticCurveTo(356, 430, 322, 402); c.stroke();
  c.fillStyle = '#e8b85e'; c.beginPath(); c.ellipse(316, 396, 26, 17, -0.7, 0, 7); c.fill();
  text(c, 'Curator’s tube', 356, 534, 13, CREAM, 'center');
  c.strokeStyle = GOLD; c.lineWidth = 5;
  [[352, 160, 0.5], [386, 150, -0.4], [416, 168, 1.1]].forEach(([x, y, a]) => {
    c.beginPath(); c.moveTo(x, y + 60); c.lineTo(x + Math.sin(a) * 56, y + 60 - Math.cos(a) * 56); c.stroke();
  });
  text(c, 'spare hands', 380, 246, 13, CREAM, 'center');
  // THE GREAT CLOCK — focal point
  c.fillStyle = '#3a2a18'; rr(c, 452, 96, 376, 404, 18); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; rr(c, 452, 96, 376, 404, 18); c.stroke();
  const wound = s.phase === 'ending';
  clockFace(c, 640, 252, 128, t, !wound, '#fdf3d8');
  text(c, 'THE GREAT CLOCK', 640, 118, 21, GOLD, 'center', '700');
  // pendulum behind glass
  c.fillStyle = 'rgba(159,216,255,0.12)'; rr(c, 566, 398, 148, 88, 8); c.fill();
  const swing = wound ? Math.sin(t * 0.0032) * 0.4 : 0.03;
  c.strokeStyle = GOLD; c.lineWidth = 5;
  c.beginPath(); c.moveTo(640, 402); c.lineTo(640 + Math.sin(swing) * 66, 402 + Math.cos(swing) * 66); c.stroke();
  c.fillStyle = GOLD; c.beginPath(); c.arc(640 + Math.sin(swing) * 70, 402 + Math.cos(swing) * 70, 17, 0, 7); c.fill();
  if (s.flags.crankFitted) drawItemIcon(c, 'crank', 796, 380, 58);
  else text(c, 'crank missing', 796, 380, 14, '#e88ab0', 'center', '700');
  // belt wheel
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 10;
  c.beginPath(); c.arc(912, 362, 52, 0, 7); c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    c.lineWidth = 6; c.beginPath(); c.moveTo(912, 362);
    c.lineTo(912 + Math.cos(a) * 52, 362 + Math.sin(a) * 52); c.stroke();
  }
  if (s.flags.beltFitted) {
    c.strokeStyle = '#57b877'; c.lineWidth = 9;
    c.beginPath(); c.arc(912, 362, 60, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(868, 322); c.lineTo(790, 300); c.stroke();
    text(c, 'vine belt ✓', 912, 442, 14, TEAL, 'center', '700');
  } else text(c, 'belt snapped', 912, 442, 14, '#e88ab0', 'center', '700');
  // hour-orbs shelf
  c.fillStyle = '#4a3018'; c.fillRect(956, 322, 272, 10); c.fillRect(956, 232, 272, 10);
  for (let i = 0; i < 7; i++) {
    const x = 992 + (i % 4) * 66, y = i < 4 ? 196 : 286, home = i < s.hours;
    if (home) glow(c, x, y, 48, '#ffd34e', 0.55);
    c.fillStyle = home ? '#ffd34e' : 'rgba(120,110,140,0.5)';
    c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 24, 0, 7); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 15); c.stroke();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 6); c.stroke();
  }
  text(c, `HOUR-ORBS · ${s.hours}/7 HOME`, 1092, 352, 15, GOLD, 'center', '700');
  // gears wall
  for (let i = 0; i < 4; i++) {
    const x = 1000 + i * 66, y = 452, r = 26 - (i % 2) * 6, rot = t * 0.0002 * (i % 2 ? -1 : 1);
    c.fillStyle = '#6b5322';
    for (let k = 0; k < 8; k++) {
      const a = rot + (k / 8) * Math.PI * 2;
      c.save(); c.translate(x, y); c.rotate(a); c.fillRect(r - 4, -5, 11, 10); c.restore();
    }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#2e2110'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
  }
  // seven candles
  for (let i = 0; i < 7; i++) {
    const x = 478 + i * 54, lit = i < s.hours;
    c.fillStyle = '#e8dcc8'; rr(c, x - 9, 516, 18, 34, 3); c.fill();
    if (lit) {
      glow(c, x, 502, 42, '#ffb45e', 0.55);
      c.fillStyle = '#ffd34e';
      c.beginPath(); c.ellipse(x, 504 + Math.sin(t * 0.01 + i * 2) * 1.6, 6, 11, 0, 0, 7); c.fill();
    }
  }
  // warning sign + porthole
  c.fillStyle = '#f7ead2'; rr(c, 858, 92, 164, 62, 5); c.fill();
  text(c, 'WIND ONLY WHEN', 940, 112, 14, INK, 'center', '700');
  text(c, 'THE SEVEN ARE HOME', 940, 134, 14, INK, 'center', '700');
  c.fillStyle = '#0d2b4d'; c.beginPath(); c.arc(1146, 118, 44, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.arc(1146, 118, 44, 0, 7); c.stroke();
  c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(1146, 140, 15, Math.PI, 0); c.fill(); // frozen dawn
  door(c, 14, 430, 66, 130, '#3d2818', '← CLOCKS');
  dust(c, t, 30, 'rgba(255,214,150,');
}

const PAINTERS = { lobby: paintLobby, clocks: paintClocks, glasshouse: paintGlasshouse, observatory: paintObservatory, vault: paintVault };

// ---------------- Wren, the night guard ----------------
export function drawWren(c, s, t, walking) {
  const x = s.wrenX, feet = 552, bob = walking ? Math.abs(Math.sin(t * 0.016)) * 5 : Math.sin(t * 0.002) * 1.6;
  const dir = s.facing;
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.beginPath(); c.ellipse(x, feet + 4, 34, 8, 0, 0, 7); c.fill();
  glow(c, x + dir * 40, feet - 74, 92, '#ffb45e', 0.30); // her lantern light
  const hipY = feet - 62 - bob;
  // legs (walk cycle)
  c.strokeStyle = '#2c2c44'; c.lineWidth = 13; c.lineCap = 'round';
  const stride = walking ? Math.sin(t * 0.016) * 20 : 7;
  c.beginPath(); c.moveTo(x, hipY); c.lineTo(x + stride, feet); c.stroke();
  c.beginPath(); c.moveTo(x, hipY); c.lineTo(x - stride, feet); c.stroke();
  // boots
  c.fillStyle = '#1c1408';
  rr(c, x + stride - 8, feet - 7, 22, 9, 4); c.fill();
  rr(c, x - stride - 8, feet - 7, 22, 9, 4); c.fill();
  // long teal coat
  const coat = c.createLinearGradient(x, hipY - 78, x, feet - 18);
  coat.addColorStop(0, '#1e7d74'); coat.addColorStop(1, '#0f4a4a');
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(x - 24, hipY - 74);
  c.quadraticCurveTo(x, hipY - 88, x + 24, hipY - 74);
  c.lineTo(x + 30 + (walking ? -dir * 6 : 0), feet - 20 - bob);
  c.quadraticCurveTo(x, feet - 10 - bob, x - 30 + (walking ? -dir * 6 : 0), feet - 20 - bob);
  c.closePath(); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, hipY - 80); c.lineTo(x, feet - 24 - bob); c.stroke();
  c.fillStyle = GOLD;
  [-58, -38, -18].forEach((dy) => { c.beginPath(); c.arc(x + dir * 7, hipY + dy, 3.6, 0, 7); c.fill(); });
  // scarf
  c.fillStyle = '#d94f6a';
  rr(c, x - 17, hipY - 92, 34, 13, 6); c.fill();
  c.beginPath(); c.moveTo(x - dir * 12, hipY - 82);
  c.quadraticCurveTo(x - dir * 34, hipY - 52, x - dir * 26, hipY - 26);
  c.lineTo(x - dir * 10, hipY - 40); c.closePath(); c.fill();
  // arm holding lantern forward
  c.strokeStyle = '#14665e'; c.lineWidth = 12;
  c.beginPath(); c.moveTo(x + dir * 18, hipY - 66);
  c.quadraticCurveTo(x + dir * 38, hipY - 44, x + dir * 42, hipY - 22); c.stroke();
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x + dir * 42, hipY - 22); c.lineTo(x + dir * 42, hipY - 12); c.stroke();
  c.fillStyle = '#3a2a18'; rr(c, x + dir * 42 - 11, hipY - 12, 22, 30, 4); c.fill();
  c.fillStyle = '#ffd34e'; rr(c, x + dir * 42 - 7, hipY - 8, 14, 22, 3); c.fill();
  // back arm swinging
  c.strokeStyle = '#14665e'; c.lineWidth = 11;
  const armSwing = walking ? Math.sin(t * 0.016) * 14 : 3;
  c.beginPath(); c.moveTo(x - dir * 18, hipY - 66);
  c.quadraticCurveTo(x - dir * 28, hipY - 38, x - dir * 24 + armSwing, hipY - 14); c.stroke();
  // head + hair bun + cap
  const headY = hipY - 108;
  c.fillStyle = '#e8b48a'; c.beginPath(); c.arc(x + dir * 3, headY, 19, 0, 7); c.fill();
  c.fillStyle = '#4a2c1c';
  c.beginPath(); c.arc(x - dir * 4, headY - 8, 19, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  c.beginPath(); c.arc(x - dir * 18, headY - 16, 9, 0, 7); c.fill(); // bun
  c.fillStyle = '#0f4a4a'; rr(c, x - 20, headY - 24, 42, 11, 5); c.fill(); // guard cap
  c.fillStyle = GOLD; c.beginPath(); c.arc(x + dir * 16, headY - 19, 4, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(x + dir * 12, headY + 1, 2.8, 0, 7); c.fill();
  c.strokeStyle = '#8a4a5a'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(x + dir * 10, headY + 7, 6, 0.1 * Math.PI, 0.7 * Math.PI); c.stroke();
  text(c, 'WREN', x, feet + 22, 13, 'rgba(247,234,210,0.85)', 'center', '700');
}

// ---------------- Inventory icons ----------------
export function drawItemIcon(c, icon, x, y, size = 40) {
  const u = size / 40;
  c.save(); c.translate(x, y); c.scale(u, u); c.lineCap = 'round';
  switch (icon) {
    case 'key':
      c.strokeStyle = GOLD; c.lineWidth = 5;
      c.beginPath(); c.arc(-9, 0, 9, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(17, 0); c.stroke();
      c.beginPath(); c.moveTo(11, 0); c.lineTo(11, 8); c.moveTo(17, 0); c.lineTo(17, 10); c.stroke();
      break;
    case 'mouse':
      c.fillStyle = '#c9c2d8'; c.beginPath(); c.ellipse(0, 3, 16, 10, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(-9, -6, 7, 0, 7); c.arc(7, -7, 7, 0, 7); c.fill();
      c.strokeStyle = '#e88ab0'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-15, 5); c.quadraticCurveTo(-26, 10, -24, -2); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(9, 1, 2.4, 0, 7); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -14); c.stroke();
      c.beginPath(); c.arc(0, -16, 4, 0, 7); c.stroke();
      break;
    case 'oil':
      c.fillStyle = '#b0653a'; rr(c, -11, -4, 22, 20, 4); c.fill();
      c.fillStyle = '#8a4a28'; c.beginPath(); c.moveTo(-11, -4); c.lineTo(0, -17); c.lineTo(11, -4); c.closePath(); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 4;
      c.beginPath(); c.moveTo(6, -12); c.lineTo(18, -18); c.stroke();
      c.fillStyle = '#ffd34e'; c.beginPath(); c.arc(0, 6, 5, 0, 7); c.fill();
      break;
    case 'cylinder':
      c.fillStyle = '#3a2a18'; rr(c, -16, -9, 32, 18, 8); c.fill();
      c.strokeStyle = '#c9a86a'; c.lineWidth = 2.4;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 6, -9); c.lineTo(i * 6, 9); c.stroke(); }
      c.fillStyle = GOLD; c.beginPath(); c.arc(-18, 0, 5, 0, 7); c.arc(18, 0, 5, 0, 7); c.fill();
      break;
    case 'can': case 'mooncan': {
      c.fillStyle = '#2e7d4f'; rr(c, -12, -8, 24, 24, 5); c.fill();
      c.strokeStyle = '#2e7d4f'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-12, 2); c.lineTo(-22, -8); c.stroke();
      c.beginPath(); c.arc(0, -8, 10, Math.PI, 0); c.stroke();
      if (icon === 'mooncan') {
        c.fillStyle = '#cfe8ff'; c.beginPath(); c.arc(0, 4, 7, 0, 7); c.fill();
        c.fillStyle = '#2e7d4f'; c.beginPath(); c.arc(3, 2, 6, 0, 7); c.fill();
      }
      break;
    }
    case 'shears':
      c.strokeStyle = '#d8dee8'; c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(-12, 13); c.lineTo(15, -14); c.stroke();
      c.beginPath(); c.moveTo(12, 13); c.lineTo(-15, -14); c.stroke();
      c.beginPath(); c.arc(-13, 15, 6, 0, 7); c.stroke();
      c.beginPath(); c.arc(13, 15, 6, 0, 7); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill();
      break;
    case 'rope':
      c.strokeStyle = '#57b877'; c.lineWidth = 5;
      c.beginPath(); c.arc(0, 0, 14, 0, 7); c.stroke();
      c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.stroke();
      c.fillStyle = '#2e7d4f'; c.beginPath(); c.ellipse(14, -12, 8, 4.5, 0.7, 0, 7); c.fill();
      break;
    case 'crank':
      c.strokeStyle = '#c9962e'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-16, 10); c.lineTo(2, 10); c.lineTo(2, -8); c.lineTo(16, -8); c.stroke();
      c.fillStyle = '#5a3a1c'; rr(c, 11, -16, 10, 17, 4); c.fill();
      c.fillStyle = GOLD; c.beginPath(); c.arc(-16, 10, 6, 0, 7); c.fill();
      break;
    case 'chart':
      c.fillStyle = '#16204d'; rr(c, -16, -15, 32, 30, 3); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 2; rr(c, -16, -15, 32, 30, 3); c.stroke();
      c.fillStyle = '#ffe9a8';
      [[-8, -8], [8, -8], [0, 0], [-7, 9], [7, 9]].forEach(([px, py]) => {
        c.beginPath(); c.arc(px, py, 2.6, 0, 7); c.fill();
      });
      break;
    case 'lantern':
      c.fillStyle = '#3a2a18'; rr(c, -11, -12, 22, 30, 4); c.fill();
      c.fillStyle = '#9fd8ff'; rr(c, -7, -8, 14, 22, 3); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 3;
      c.beginPath(); c.arc(0, -15, 6, Math.PI, 0); c.stroke();
      break;
    case 'plate':
      c.fillStyle = '#c9962e'; rr(c, -18, -10, 36, 20, 3); c.fill();
      c.fillStyle = INK; text(c, 'E. VANE', 0, 1, 11, INK, 'center', '700');
      break;
    default:
      c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill();
  }
  c.restore();
}

// ---------------- HUD, text box, inventory ----------------
function paintHud(c, s, ui) {
  grad(c, 0, 0, W, HUD_H, [[0, '#191126'], [1, '#241a3d']]);
  c.fillStyle = GOLD; c.fillRect(0, HUD_H - 2, W, 2);
  text(c, '🕰 HOURS RETURNED', 16, 20, 15, GOLD, 'left', '700');
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 34, home = i < s.hours;
    if (home) glow(c, x, 42, 24, '#ffd34e', 0.6);
    c.fillStyle = home ? '#ffd34e' : 'rgba(150,140,180,0.4)';
    c.beginPath(); c.arc(x, 42, 11, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x, 42); c.lineTo(x, 35); c.stroke();
    c.beginPath(); c.moveTo(x, 42); c.lineTo(x + 5, 45); c.stroke();
  }
  text(c, `${s.hours} / 7`, 276, 42, 19, '#ffe9a8', 'left', '700');
  text(c, ROOMS[s.room].name.toUpperCase(), 585, 17, 17, CREAM, 'center', '700');
  text(c, `Objective: ${objectiveText(s)}`, 585, 41, 14.5, TEAL, 'center', '600');
  for (const b of BUTTONS) {
    const active = (b.id === 'hotspots' && ui.showHotspots) || (b.id === 'journal' && ui.overlay === 'journal')
      || (b.id === 'mute' && ui.muted);
    c.fillStyle = active ? '#5a4480' : '#2c2148';
    rr(c, b.x, b.y, b.w, b.h, 8); c.fill();
    c.strokeStyle = active ? GOLD : 'rgba(242,193,78,0.55)'; c.lineWidth = 2;
    rr(c, b.x, b.y, b.w, b.h, 8); c.stroke();
    text(c, b.id === 'mute' && ui.muted ? '✕ (M)' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 14.5, CREAM, 'center', '700');
  }
}

function paintTextBox(c, s, ui) {
  grad(c, 0, SCENE_B, W, TEXT_B - SCENE_B, [[0, '#1d1533'], [1, '#141126']]);
  c.fillStyle = 'rgba(242,193,78,0.7)'; c.fillRect(0, SCENE_B, W, 2);
  const line = ui.currentLine;
  if (line) {
    if (line.who) text(c, line.who, 22, SCENE_B + 17, 16, GOLD, 'left', '700');
    const shown = line.text.slice(0, Math.floor(ui.typeChars));
    wrap(c, shown, 22, SCENE_B + (line.who ? 41 : 32), 1120, 19, CREAM, 23);
    if (ui.typeChars >= line.text.length && (ui.queueLength > 0 || s.dialogue)) {
      text(c, '▼ click / Space', 1258, TEXT_B - 14, 13, TEAL, 'right', '700');
    }
  } else if (s.selected) {
    text(c, `Using: ${ITEMS[s.selected].name} — click where it belongs (click the item again to put it away)`,
      22, SCENE_B + 32, 18, '#ffe9a8', 'left', '600');
  } else {
    text(c, 'Click a hotspot to walk there and use it · select an item below, then click its target · H shows hotspots',
      22, SCENE_B + 32, 16.5, 'rgba(247,234,210,0.75)', 'left', '500');
  }
  // dialogue choices
  if (s.dialogue && ui.choicesReady) {
    const choices = s.dialogue.choices;
    choices.forEach((ch, i) => {
      const y = SCENE_B - 16 - (choices.length - i) * 46;
      c.fillStyle = 'rgba(20,17,38,0.92)'; rr(c, 330, y, 620, 40, 10); c.fill();
      c.strokeStyle = ui.hoverChoice === i ? GOLD : 'rgba(242,193,78,0.6)';
      c.lineWidth = ui.hoverChoice === i ? 3.5 : 2; rr(c, 330, y, 620, 40, 10); c.stroke();
      text(c, ch.label, 640, y + 21, 18, CREAM, 'center', '600');
    });
  }
  // dial buttons
  if (ui.dialsOpen && !s.flags.innerOpen) {
    DIAL_BUTTONS.forEach((b, i) => {
      c.fillStyle = 'rgba(20,17,38,0.94)'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 2.5; rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
      text(c, `Dial ${i + 1}: ${s.dials[i]} ▲`, b.x + b.w / 2, b.y + 33, 21, '#ffe9a8', 'center', '700');
    });
    text(c, 'Click a dial to turn it · code from the telescope', 640, 552, 15, TEAL, 'center', '600');
  }
}

function paintInventory(c, s, ui) {
  grad(c, 0, TEXT_B, W, H - TEXT_B, [[0, '#241a3d'], [1, '#191126']]);
  c.fillStyle = 'rgba(242,193,78,0.7)'; c.fillRect(0, TEXT_B, W, 2);
  s.inventory.forEach((item, i) => {
    const x = INV_X + i * (SLOT + SLOT_GAP), y = INV_Y + 6;
    const sel = s.selected === item;
    c.fillStyle = sel ? '#5a4480' : '#2c2148'; rr(c, x, y, SLOT, SLOT - 8, 9); c.fill();
    c.strokeStyle = sel ? GOLD : 'rgba(242,193,78,0.5)'; c.lineWidth = sel ? 3.5 : 2;
    rr(c, x, y, SLOT, SLOT - 8, 9); c.stroke();
    drawItemIcon(c, ITEMS[item].icon, x + SLOT / 2, y + (SLOT - 8) / 2, 38);
  });
  if (s.inventory.length === 0) {
    text(c, '(empty — search the coat, the desk, the toy box…)', INV_X + 130, INV_Y + 28, 15,
      'rgba(247,234,210,0.6)', 'left', '500');
  }
  const selItem = s.selected || ui.hoverItem;
  if (selItem && ITEMS[selItem]) {
    text(c, `${ITEMS[selItem].name} — ${ITEMS[selItem].blurb}`, 1264, TEXT_B + 34, 16, '#ffe9a8', 'right', '600');
  } else {
    const mins = Math.floor(s.elapsed / 60), secs = Math.floor(s.elapsed % 60);
    text(c, `Night shift ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · hints used ${s.hintsUsed} · dawn is coming`,
      1264, TEXT_B + 34, 15, 'rgba(247,234,210,0.7)', 'right', '500');
  }
}

function paintHotspotMarks(c, s, ui, t) {
  if (!ui.showHotspots && !ui.hover) return;
  for (const hs of HOTSPOTS[s.room]) {
    const isHover = ui.hover && ui.hover.id === hs.id;
    if (!ui.showHotspots && !isHover) continue;
    c.strokeStyle = isHover ? GOLD : 'rgba(127,216,201,0.75)';
    c.lineWidth = isHover ? 3.5 : 2;
    c.setLineDash(isHover ? [] : [7, 6]);
    rr(c, hs.x, hs.y, hs.w, hs.h, 10); c.stroke();
    c.setLineDash([]);
    const pulse = 4 + Math.sin(t * 0.006) * 1.6;
    c.fillStyle = isHover ? GOLD : TEAL;
    c.beginPath(); c.arc(hs.x + hs.w / 2, hs.y + 12, pulse, 0, 7); c.fill();
  }
  if (ui.hover) {
    const label = (s.selected ? `Use ${ITEMS[s.selected].name} on ` : '') + ui.hover.label;
    c.font = '700 17px Georgia, serif';
    const wdt = c.measureText(label).width + 28;
    const x = Math.max(8, Math.min(W - wdt - 8, ui.mouse.x - wdt / 2));
    const y = Math.max(HUD_H + 6, ui.mouse.y - 52);
    c.fillStyle = 'rgba(20,17,38,0.94)'; rr(c, x, y, wdt, 34, 9); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; rr(c, x, y, wdt, 34, 9); c.stroke();
    text(c, label, x + wdt / 2, y + 18, 17, '#ffe9a8', 'center', '700');
  }
}

function paintBanner(c, s, t) {
  if (!s.banner) return;
  const age = t - s.bannerAt;
  if (age > 3400) return;
  const alpha = age < 300 ? age / 300 : age > 2800 ? (3400 - age) / 600 : 1;
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, alpha));
  glow(c, 640, 300, 340, '#ffd34e', 0.4);
  c.fillStyle = 'rgba(20,17,38,0.88)'; rr(c, 340, 256, 600, 88, 16); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3.5; rr(c, 340, 256, 600, 88, 16); c.stroke();
  text(c, `✦ ${s.banner} ✦`, 640, 290, 38, '#ffe9a8', 'center', '700');
  text(c, 'an exhibit lets go of its stolen hour', 640, 322, 16, TEAL, 'center', '600');
  c.restore();
}

function paintJournal(c, s) {
  c.fillStyle = 'rgba(10,8,24,0.78)'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f3e5c8'; rr(c, 290, 84, 700, 540, 14); c.fill();
  c.strokeStyle = '#8a6a2e'; c.lineWidth = 4; rr(c, 290, 84, 700, 540, 14); c.stroke();
  text(c, '📓 WREN’S JOURNAL', 640, 122, 27, '#3a2a18', 'center', '700');
  text(c, `Objective: ${objectiveText(s)}`, 640, 156, 17, '#6e2f3a', 'center', '700');
  let y = 192;
  for (const entry of s.journal.slice(-9)) {
    y = wrap(c, `• ${entry}`, 336, y, 608, 16.5, '#2c2148', 21) + 7;
    if (y > 580) break;
  }
  text(c, 'J / Esc / click to close', 640, 602, 14.5, '#6b5322', 'center', '600');
}

// ---------------- Title & ending screens ----------------
export const TITLE_BUTTONS = [
  { id: 'start', label: '▶  Begin the night shift', x: 470, y: 424, w: 340, h: 50 },
  { id: 'continue', label: 'Continue saved shift', x: 470, y: 482, w: 340, h: 42 },
];
export const END_BUTTON = { id: 'again', label: '▶  Play again', x: 500, y: 522, w: 280, h: 48 };

function paintTitle(c, s, ui, t) {
  PAINTERS.lobby(c, s, t);
  drawWren(c, s, t, false);
  paintHud(c, s, ui);
  paintTextBox(c, s, ui);
  paintInventory(c, s, ui);
  // title panel over the arch
  c.fillStyle = 'rgba(16,12,34,0.90)'; rr(c, 316, 64, 648, 348, 20); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3.5; rr(c, 316, 64, 648, 348, 20); c.stroke();
  text(c, '🕰 MUSEUM OF LOST HOURS 🕰', 640, 108, 38, '#ffe9a8', 'center', '700');
  text(c, 'Return the hours the exhibits stole — before dawn, or the museum keeps yours.',
    640, 144, 17.5, TEAL, 'center', '600');
  wrap(c, 'You are Wren, the new night guard. Seven exhibits each stole one hour from someone’s life, and at midnight the Great Clock stopped to hold them. Explore 5 painted rooms, solve 8 chained puzzles, talk to a portrait and a moth librarian, and return all 7 hours.',
    356, 176, 568, 16.5, CREAM, 23);
  text(c, 'HOW TO PLAY', 640, 272, 15, GOLD, 'center', '700');
  text(c, 'Click a hotspot — Wren walks there and uses it · select an inventory item, then click its target', 640, 296, 14.5, CREAM, 'center', '500');
  text(c, 'Hold H to reveal hotspots (no pixel-hunting) · J journal · ? three-tier hints · M mute · saves automatically',
    640, 318, 14.5, CREAM, 'center', '500');
  text(c, '5 rooms · 70 hotspots · 12 items · 8 puzzles · 2 NPCs · 2 endings', 640, 348, 16.5, '#ffe9a8', 'center', '700');
  text(c, '“DO NOT LET IT KEEP YOURS.” — tonight’s logbook', 640, 376, 15, '#e8a8c8', 'center', '600');
  for (const b of TITLE_BUTTONS) {
    if (b.id === 'continue' && !ui.hasSave) continue;
    const hover = ui.hoverButton === b.id;
    c.fillStyle = hover ? '#6e2f3a' : '#4a2432'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = hover ? 4 : 2.5; rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, '#ffe9a8', 'center', '700');
  }
}

function paintEnding(c, s, ui, t) {
  const dawn = s.ending === 'dawn';
  PAINTERS.vault(c, s, t);
  if (dawn) {
    const g = c.createLinearGradient(0, HUD_H, 0, SCENE_B);
    g.addColorStop(0, 'rgba(255,190,90,0.42)'); g.addColorStop(1, 'rgba(255,140,90,0.10)');
    c.fillStyle = g; c.fillRect(0, HUD_H, W, SCENE_B - HUD_H);
    glow(c, 640, 240, 520, '#ffd34e', 0.5);
  } else {
    c.fillStyle = 'rgba(30,34,52,0.45)'; c.fillRect(0, HUD_H, W, SCENE_B - HUD_H);
  }
  drawWren(c, s, t, false);
  paintHud(c, s, ui);
  paintTextBox(c, s, ui);
  paintInventory(c, s, ui);
  c.fillStyle = 'rgba(16,12,34,0.90)'; rr(c, 290, 80, 700, 428, 20); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3.5; rr(c, 290, 80, 700, 428, 20); c.stroke();
  text(c, dawn ? '🌅 DAWN — THE SEVEN ARE HOME' : '🌫 A THIN, GREY DAWN', 640, 136, 36, '#ffe9a8', 'center', '700');
  wrap(c, dawn
    ? 'The Great Clock breathes in, and time breathes out. Outside, the baker finishes his step, the pigeon lands, and seven strangers wake with an hour they thought was gone forever. E. Vane’s portrait is smiling. Madame Moth is already shelving the sunrise.'
    : `You wound the clock with only ${s.hours} of 7 hours home. Dawn arrives, thin and grey. The missing hours stay stolen — and somewhere in the walls, the museum writes your name in pencil, lightly, in the margin. (Return all 7 for the true dawn.)`,
    360, 188, 560, 17.5, CREAM, 24);
  const mins = Math.floor(s.elapsed / 60), secs = Math.floor(s.elapsed % 60);
  const stats = [
    ['Hours returned', `${s.hours} / 7`],
    ['Night shift time', `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`],
    ['Hints used', String(s.hintsUsed)],
    ['Clicks', String(s.clicks)],
    ['Rank', rankTitle(s)],
  ];
  stats.forEach(([k, v], i) => {
    const y = 326 + i * 37;
    text(c, k, 440, y, 18, TEAL, 'left', '600');
    text(c, v, 840, y, 19, '#ffe9a8', 'right', '700');
  });
  const b = END_BUTTON, hover = ui.hoverButton === 'again';
  c.fillStyle = hover ? '#6e2f3a' : '#4a2432'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = hover ? 4 : 2.5; rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
  text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, '#ffe9a8', 'center', '700');
}

// ---------------- Main render ----------------
export function render(c, s, ui, t) {
  c.clearRect(0, 0, W, H);
  if (s.phase === 'title') { paintTitle(c, s, ui, t); return; }
  if (s.phase === 'ending') { paintEnding(c, s, ui, t); paintBanner(c, s, t); return; }
  PAINTERS[s.room](c, s, t);
  drawWren(c, s, t, ui.walking);
  paintHotspotMarks(c, s, ui, t);
  paintHud(c, s, ui);
  paintTextBox(c, s, ui);
  paintInventory(c, s, ui);
  paintBanner(c, s, t);
  if (ui.overlay === 'journal') paintJournal(c, s);
}
