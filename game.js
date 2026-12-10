'use strict';
// Ghawwas: Pearl Depths. Original survivor-style game. Plain canvas, no libraries.

// ---------- canvas ----------
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
const $ = id => document.getElementById(id);
let DPR = 1, SC = 1, VW = 300, VH = 300;   // VW/VH = view size in world pixels
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cvs.width = Math.round(innerWidth * DPR); cvs.height = Math.round(innerHeight * DPR);
  const short = Math.min(innerWidth, innerHeight);
  SC = Math.max(1.2, short / (short < 500 ? 250 : 300)) * DPR;   // phones zoom in a little
  VW = cvs.width / SC; VH = cvs.height / SC;
}
addEventListener('resize', resize); resize();

// ---------- helpers ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const fmt = t => { t = Math.floor(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- pixel sprites ----------
function mkSprite(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
function whiteOf(src) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}

const DIVER_PAL = { h: '#2b1a10', s: '#c98a5a', G: '#7fe3ff', w: '#f1ead6', b: '#1f4f7a', f: '#f2c230' };
const DIVER_TOP = ['...hhhh...', '..hhhhhh..', '..hsGGGs..', '..ssGGGs..', '...ssss...', '..wwwwww..', '.swwwwwws.', '.s.wwww.s.', '...wwww...', '...bbbb...'];
const CRAB_PAL = { c: '#ffb05e', r: '#e0532f', R: '#9e2a1c', e: '#111' };
const CRAB_TOP = ['c..........c', 'cc........cc', '.cc.e..e.cc.', '..crrrrrrc..', '.rrrrrrrrrr.', 'rrRrrrrrrRrr', '.rRRRRRRRRr.'];
const EEL_PAL = { g: '#6fae3c', G: '#3f7a24', e: '#ffe14d' };
const JELLY_PAL = { p: '#f0b0ff', P: '#b04de0', e: '#fff', t: '#e58cff' };

const SPR = {
  // idle: upright, treading water (fins kick slowly)
  idleA: mkSprite([...DIVER_TOP, '...s..s...', '..ff..ff..'], DIVER_PAL),
  idleB: mkSprite([...DIVER_TOP, '...s..s...', '...ffff...'], DIVER_PAL),
  // swimming: horizontal side view, head to the right, scissor kick
  swimA: mkSprite([
    'f..........hhh....',
    'ffss.......hhhh...',
    '..ssbbwwwwwhsGG...',
    '..ssbbwwwwwsssssss',
    'ffss..............',
    'f.................'], DIVER_PAL),
  swimB: mkSprite([
    '...........hhh....',
    '...........hhhh...',
    'ffssbbwwwwwhsGG...',
    'ffssbbwwwwwsssssss',
    '..................',
    '..................'], DIVER_PAL),
  crabA: mkSprite([...CRAB_TOP, '..r.r..r.r..', '.r..r..r..r.'], CRAB_PAL),
  crabB: mkSprite([...CRAB_TOP, '..r.r..r.r..', '..r.r..r.r..'], CRAB_PAL),
  eel: mkSprite(['..gggggggg....', '.gGGGGGGGGgg..', 'gGeGGGGGGGGGgg', '.gGGGGGGGGgg.g', '..gggggggg....'], EEL_PAL),
  jellyA: mkSprite(['...pppp...', '..pPPPPp..', '.pPPPPPPp.', '.pPePPePp.', '.pPPPPPPp.', '..pppppp..', '..t.t.t.t.', '.t.t.t.t..', '..t.t.t.t.'], JELLY_PAL),
  jellyB: mkSprite(['...pppp...', '..pPPPPp..', '.pPPPPPPp.', '.pPePPePp.', '.pPPPPPPp.', '..pppppp..', '.t.t.t.t..', '..t.t.t.t.', '.t.t.t.t..'], JELLY_PAL),
  puffer: mkSprite(['...s.s.s...', '..yyyyyyy..', '.syyyyyyys.', 'syyeyyyyyyt', '.yyyyyyyytt', 'syywwwwwyyt', '.syyyyyyys.', '..yyyyyyy..', '...s.s.s...'], { y: '#f2d14b', s: '#a8852a', e: '#111', w: '#fff4c0', t: '#e0a830' }),
  shark: mkSprite(['......ss..........', '.....sss..........', '..sssssssssssss..s', '.sesSSSSSSSSSSSSss', 'ssssSSSSSSSSSSSss.', '.wwwwwwwwwwwsss..s', '...........ss.....'], { s: '#5c7a8c', S: '#7d9aab', e: '#111', w: '#dfe8ee' }),
  manta: mkSprite(['..........mm..........', '.........mMMm.........', 'm.......mMMMMm.......m', 'mm.....mMMMMMMm.....mm', '.mmm..mMMeMMeMMm..mmm.', '..mmmmMMMMMMMMMMmmmm..', '...mmMMMMMMMMMMMMmm...', '....mmmMMMMMMMMmmm....', '......mmmMMMMmmm......', '..........mm..........', '..........m...........', '...........m..........'], { m: '#3a2a6a', M: '#6a4ab0', e: '#ff5ad8' }),
  pearl: mkSprite(['.www.', 'wWWww', 'wWwwe', 'wwwwe', '.eee.'], { w: '#f3eee4', W: '#fff', e: '#b9b3c9' }),
  anchor: mkSprite(['....o....', '...o.o...', '....o....', '..ooooo..', '....o....', '....o....', 'o...o...o', '.o..o..o.', '..ooooo..'], { o: '#b8c6d0' }),
  coral: mkSprite(['...c...', '..cC...', '..cCc.c', 'c.cCc.C', 'CccCccC', '.cCCCc.', '..cCc..', '..ccc..', '..ccc..'], { c: '#ff6f8f', C: '#ffc0cf' }),
  gem0: mkSprite(['..a..', '.aAa.', 'aAAAa', '.aAa.', '..a..'], { a: '#2fd07a', A: '#c8ffe0' }),
  gem1: mkSprite(['..a..', '.aAa.', 'aAAAa', '.aAa.', '..a..'], { a: '#2f8fe0', A: '#d0f0ff' }),
  gem2: mkSprite(['..a..', '.aAa.', 'aAAAa', '.aAa.', '..a..'], { a: '#e04f9a', A: '#ffd0ea' }),
  heart: mkSprite(['.rr.rr.', 'rWrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ff4d5e', W: '#ffd0d6' }),
  conch: mkSprite(['...pp..', '..pPPp.', '.pPPPPp', 'pPPpPPp', '.ppPPp.', '..ppp..'], { p: '#e8957a', P: '#ffe3d6' }),
  chest: mkSprite(['.bbbbbbbb.', 'bBBBBBBBBb', 'bbbbyybbbb', 'bBBByyBBBb', 'bBBBBBBBBb', 'bbbbbbbbbb'], { b: '#6b3f1d', B: '#a0662f', y: '#ffd34d' }),
  weed: mkSprite(['..g..', '.g...', '.gG..', '..g..', '..gG.', '...g.', '..Gg.', '.gg..', '.g...', '.gG..'], { g: '#2f7d4f', G: '#45a866' }),
  rock: mkSprite(['..rrr..', '.rRRrrr', 'rRrrrrr', 'rrrrrrr'], { r: '#24475a', R: '#3a6a80' }),
  star: mkSprite(['..o..', 'ooooo', '.ooo.', '.o.o.', 'o...o'], { o: '#d9705a' }),
  shell: mkSprite(['.www.', 'wWwWw', 'wWwWw', '.www.'], { w: '#e8dcc8', W: '#b9a888' }),
};
for (const k of ['crabA', 'crabB', 'eel', 'jellyA', 'jellyB', 'puffer', 'shark', 'manta']) SPR[k + 'W'] = whiteOf(SPR[k]);

const ICONS = {
  harpoon: [['......wW', '.....wWw', '....bw..', '...bb...', '..bb....', '.bb.....', 'bb......', 'b.......'], { w: '#e6eef2', W: '#fff', b: '#b07a42' }],
  pearls: [['..w..w..', '........', 'w......w', '...pp...', '...pp...', 'w......w', '........', '..w..w..'], { w: '#f3eee4', p: '#c98a5a' }],
  pulse: [['..bbbb..', '.b....b.', 'b..cc..b', 'b.c..c.b', 'b.c..c.b', 'b..cc..b', '.b....b.', '..bbbb..'], { b: '#bff4ff', c: '#4fb6ff' }],
  anchor: [['...oo...', '..o..o..', '...oo...', '.oooooo.', '...oo...', 'o..oo..o', '.o.oo.o.', '..oooo..'], { o: '#b8c6d0' }],
  coral: [['..c..c..', '..cC.c..', 'c.cC.cC.', 'cCcCccC.', '.cCCCc..', '..cCc...', '..ccc...', '..ccc...'], { c: '#ff6f8f', C: '#ffc0cf' }],
  ink: [['...kk...', '..kKKk..', '.kKKKKk.', 'kKKKKKKk', 'kKKKKKKk', '.kKKKKk.', '..k..k..', '.k....k.'], { k: '#2a1a40', K: '#7a5ab0' }],
  fins: [['y.......', 'yy......', 'yyy.....', 'yyyy....', 'yyyyy...', '.yyyyy..', '..yyyyyy', '...yyyy.'], { y: '#f2c230' }],
  lungs: [['...gg...', '..gggg..', '.tttttt.', '.tTtttt.', '.tTtttt.', '.tTtttt.', '.tttttt.', '..tttt..'], { g: '#9aa', t: '#3fa7d6', T: '#9fe0ff' }],
  shell: [['..gggg..', '.gGggGg.', 'gGggggGg', 'gggGGggg', 'gggGGggg', 'gGggggGg', '.gGggGg.', '..gggg..'], { g: '#3f8f4a', G: '#8fd16a' }],
  tide: [['..cccc..', '.c....c.', 'c..cc..c', 'c.c..c.c', 'c.c.cc.c', 'c..c...c', '.c....c.', '..cccc..'], { c: '#5fd0d0' }],
  lure: [['......yy', '.....yYy', '.....yy.', '....c...', '...c....', '..c.....', '.c......', 'c.......'], { y: '#fff27a', Y: '#fff', c: '#a08ab0' }],
  tooth: [['wwwwwwww', '.wwwwww.', '.wWwwww.', '..wWww..', '..wwww..', '...ww...', '...ww...', '........'], { w: '#f1ead6', W: '#fff' }],
  heal: [['.rr.rr..', 'rWrrrrr.', 'rrrrrrr.', '.rrrrr..', '..rrr...', '...r....', '........', '........'], { r: '#ff4d5e', W: '#ffd0d6' }],
};
const ICON_URL = {};
for (const k in ICONS) ICON_URL[k] = mkSprite(...ICONS[k]).toDataURL();

// ---------- game data ----------
// Level 6 = evolved. A weapon evolves when it is level 5 and you own its partner passive.
const WEAPONS = {
  harpoon: {
    name: 'Harpoon Gun', evo: { need: 'tooth', name: 'Narwhal Lance', info: 'Four huge lances that pierce everything.' },
    info: ['Fires a harpoon at the nearest foe.', '+1 harpoon', '+damage, pierces 2 foes', '+1 harpoon, faster reload', '+damage, pierces 4 foes'],
    st: l => ({ dmg: [0, 12, 12, 18, 18, 26, 40][l], cd: [0, 0.85, 0.85, 0.75, 0.6, 0.6, 0.45][l], n: [0, 1, 2, 2, 3, 3, 4][l], pierce: [0, 1, 1, 2, 2, 4, 99][l], spd: l === 6 ? 300 : 240 }),
  },
  pearls: {
    name: 'Pearl Ring', evo: { need: 'tide', name: 'Moon Halo', info: 'Seven great pearls race around you.' },
    info: ['Pearls circle you and strike foes.', '+1 pearl', '+damage, wider ring', '+1 pearl', '+1 pearl, faster spin'],
    st: l => ({ dmg: [0, 9, 9, 13, 13, 15, 26][l], n: [0, 2, 3, 3, 4, 5, 7][l], r: [0, 30, 30, 38, 38, 42, 50][l], spin: [0, 3, 3, 3.2, 3.2, 4.2, 5][l], sz: l === 6 ? 1.6 : 1 }),
  },
  pulse: {
    name: 'Bubble Burst', evo: { need: 'lungs', name: 'Maelstrom', info: 'A giant whirlpool blast, twice as often.' },
    info: ['A burst of bubbles hits and pushes back nearby foes.', '+size', '+damage, faster', '+size', '+damage, faster'],
    st: l => ({ dmg: [0, 14, 14, 22, 22, 32, 50][l], cd: [0, 2.6, 2.6, 2.2, 2.2, 1.8, 1.2][l], r: [0, 44, 54, 54, 64, 64, 90][l] }),
  },
  anchor: {
    name: 'Spinning Anchor', evo: { need: 'shell', name: 'Kraken Anchor', info: 'Four giant anchors sweep around you.' },
    info: ['Throws an anchor that flies out and swings back.', '+damage', '+1 anchor', '+damage, faster', '+1 anchor'],
    st: l => ({ dmg: [0, 14, 20, 20, 28, 28, 55][l], cd: [0, 2.0, 2.0, 2.0, 1.6, 1.6, 1.2][l], n: [0, 1, 1, 2, 2, 3, 4][l], range: l === 6 ? 110 : 90, sz: l === 6 ? 1.7 : 1 }),
  },
  coral: {
    name: 'Coral Spikes', evo: { need: 'lure', name: 'Reef Cathedral', info: 'A forest of coral erupts again and again.' },
    info: ['Coral spikes burst up under foes.', '+1 spike', '+damage', '+1 spike, faster', '+2 spikes, bigger'],
    st: l => ({ dmg: [0, 12, 12, 20, 20, 28, 50][l], cd: [0, 2.4, 2.4, 2.4, 2.0, 2.0, 1.0][l], n: [0, 2, 3, 3, 4, 6, 9][l], r: [0, 14, 14, 14, 16, 18, 24][l], sz: l === 6 ? 1.5 : 1 }),
  },
  ink: {
    name: 'Squid Ink', evo: { need: 'fins', name: 'Abyss Ink', info: 'Huge black clouds that almost freeze foes.' },
    info: ['Leaves ink clouds that hurt and slow foes.', '+damage', '+size, lasts longer', '+damage', '+size, lasts longer'],
    st: l => ({ dmg: [0, 6, 9, 9, 12, 12, 20][l], r: [0, 13, 13, 16, 16, 19, 26][l], life: [0, 2, 2, 2.6, 2.6, 3.2, 4][l], slow: l === 6 ? 0.25 : 0.5 }),
  },
};
const PASSIVES = {
  fins: { name: 'Swift Fins', info: '+10% swim speed', apply: p => { p.spdMul += 0.10; } },
  lungs: { name: 'Deep Lungs', info: '+20 max breath (health)', apply: p => { p.maxHp += 20; p.hp += 20; } },
  shell: { name: 'Turtle Shell', info: 'Take 1 less damage per hit', apply: p => { p.armor += 1; } },
  tide: { name: 'Tide Rhythm', info: 'Weapons reload 8% faster', apply: p => { p.cdMul *= 0.92; } },
  lure: { name: 'Glow Lure', info: '+30% pickup range', apply: p => { p.magnet *= 1.3; } },
  tooth: { name: 'Shark Tooth', info: '+10% damage', apply: p => { p.dmgMul += 0.10; } },
};
const MAXW = 5, MAXP = 5, WSLOTS = 4, PSLOTS = 4;
const evoOf = pid => Object.keys(WEAPONS).find(w => WEAPONS[w].evo.need === pid);

const ET = {
  crab: { name: 'Reef Crab', spr: 'crab', hp: 10, spd: 22, dmg: 8, r: 6, xp: 1, col: '#ff8a4d' },
  eel: { name: 'Moray Eel', spr: 'eel', flip: true, hp: 6, spd: 46, dmg: 6, r: 6, xp: 1, col: '#8fd16a' },
  jelly: { name: 'Jelly Wisp', spr: 'jelly', hp: 22, spd: 28, dmg: 10, r: 6, xp: 2, col: '#e58cff' },
  puffer: { name: 'Pufferfish', spr: 'puffer', flip: true, hp: 55, spd: 17, dmg: 14, r: 7, xp: 4, col: '#f2d14b' },
  shark: { name: 'Reef Shark', spr: 'shark', flip: true, hp: 40, spd: 34, dmg: 16, r: 7, xp: 5, col: '#9ab8c8' },
  boss: { name: 'Elder Crab', spr: 'crab', hp: 450, spd: 26, dmg: 14, r: 16, xp: 0, col: '#ff8a4d', boss: true, size: 3 },
  queen: { name: 'Tide Mother', spr: 'manta', hp: 25000, spd: 28, dmg: 24, r: 24, xp: 0, col: '#b06aff', boss: true, final: true, size: 3 },
};
const BOSS_TIMES = [300, 600], ELITE_TIMES = [150, 450, 750], FINAL_T = 900, MAXE = 450, RMAX = 30;
const BEST_KEY = 'ghawwas_best';

// ---------- sound (WebAudio, all synthesized) ----------
const AU = { ac: null, master: null, droneGain: null, muted: false, last: {}, nextNote: 0, dTarget: -1 };
try { AU.muted = localStorage.getItem('ghawwas_mute') === '1'; } catch { }
function audioInit() {
  if (AU.ac) { AU.ac.resume(); return; }
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    AU.ac = ac; AU.master = ac.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.6; AU.master.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    AU.droneGain = ac.createGain(); AU.droneGain.gain.value = 0;
    lp.connect(AU.droneGain); AU.droneGain.connect(AU.master);
    for (const f of [73.42, 110, 73.8]) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(lp); o.start(); }
  } catch { AU.ac = null; }
}
function tone(type, f0, f1, dur, vol, delay = 0) {
  const ac = AU.ac, t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.02);
}
const arp = (type, fs, step, dur, vol) => fs.forEach((f, i) => tone(type, f, f, dur, vol, i * step));
const SFX = {   // [minimum gap in seconds, play]
  hit: [0.05, () => tone('square', 260, 120, 0.05, 0.025)],
  gem: [0.035, () => tone('sine', 1100 + Math.random() * 300, 1600, 0.05, 0.035)],
  shoot: [0.1, () => tone('triangle', 600, 250, 0.07, 0.04)],
  throw: [0.15, () => tone('triangle', 300, 520, 0.12, 0.05)],
  pulse: [0.2, () => tone('sine', 180, 50, 0.3, 0.12)],
  spike: [0.12, () => tone('square', 150, 60, 0.1, 0.04)],
  hurt: [0.2, () => tone('sawtooth', 220, 70, 0.25, 0.1)],
  level: [0.3, () => arp('triangle', [523, 659, 784], 0.08, 0.18, 0.08)],
  chest: [0.3, () => arp('triangle', [392, 523, 659, 784, 1047], 0.07, 0.2, 0.08)],
  evolve: [0.3, () => arp('square', [294, 370, 440, 587, 740, 880], 0.07, 0.16, 0.05)],
  boss: [1, () => { tone('sawtooth', 90, 40, 1.2, 0.14); tone('sawtooth', 96, 42, 1.2, 0.1); }],
  die: [1, () => tone('sawtooth', 300, 40, 1.0, 0.12)],
};
function sfx(n) {
  if (!AU.ac || AU.muted) return;
  const d = SFX[n], now = AU.ac.currentTime;
  if (now - (AU.last[n] || -9) < d[0]) return;
  AU.last[n] = now; d[1]();
}
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];   // hijaz scale, the classic Gulf / Arabic colour
function musicTick() {
  if (!AU.ac) return;
  const playing = !!S && S.state === 'play' && !AU.muted, tgt = playing ? 0.05 : 0;
  if (AU.dTarget !== tgt) { AU.dTarget = tgt; AU.droneGain.gain.setTargetAtTime(tgt, AU.ac.currentTime, 0.5); }
  if (!playing) return;
  const now = AU.ac.currentTime;
  if (now < AU.nextNote) return;
  AU.nextNote = now + (Math.random() < 0.3 ? 0.6 : 0.3);
  if (Math.random() < 0.55) { const f = 293.66 * Math.pow(2, HIJAZ[(Math.random() * HIJAZ.length) | 0] / 12); tone('triangle', f, f * 0.995, 0.5, 0.03); }
}
function setMute(m) {
  AU.muted = m;
  try { localStorage.setItem('ghawwas_mute', m ? '1' : '0'); } catch { }
  if (AU.master) AU.master.gain.value = m ? 0 : 0.6;
  for (const b of document.querySelectorAll('.mute')) { b.classList.toggle('off', m); b.textContent = m ? 'Sound off' : 'Sound on'; }
  $('mutebtn').textContent = m ? '×' : '♪';
}

// ---------- run state ----------
let S = null;
function newRun() {
  S = {
    t: 0, state: 'play', kills: 0, spawnAcc: 0, nextSwarm: 70, bossIdx: 0, eliteIdx: 0, finalSpawned: false, won: false,
    pendingLv: 0, forceEvo: false, shake: 0, banner: null, choices: [], luAt: 0, trail: 0,
    p: { x: 0, y: 0, hp: 100, maxHp: 100, spd: 62, spdMul: 1, armor: 0, magnet: 36, cdMul: 1, dmgMul: 1, lvl: 1, xp: 0, next: 5, face: 1, ang: 0, inv: 0, anim: 0, moving: false, vx: 0, vy: 0, w: { harpoon: 1 }, ps: {} },
    wst: { harpoon: { cd: 0.3 }, pearls: { ang: 0, pos: [] }, pulse: { cd: 1.5 }, anchor: { cd: 0.5 }, coral: { cd: 0.8 }, ink: { cd: 0 } },
    enemies: [], shots: [], gems: [], items: [], parts: [], rings: [], texts: [], zones: [],
  };
}

// ---------- spatial grid ----------
const CELL = 32, grid = new Map();
const gkey = (cx, cy) => (cx + 50000) * 100000 + (cy + 50000);
function gridBuild() {
  grid.clear();
  for (const e of S.enemies) {
    if (e.dead) continue;
    const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let a = grid.get(k); if (!a) { a = []; grid.set(k, a); } a.push(e);
  }
}
function near(x, y, r, cb) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const a = grid.get(gkey(cx, cy)); if (a) for (const e of a) if (!e.dead) cb(e);
  }
}

// ---------- input ----------
const keys = {};
const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (!$('menu').classList.contains('hidden') && (e.code === 'Enter' || e.code === 'Space')) { startRun(); return; }
  if (e.code === 'KeyM') setMute(!AU.muted);
  if (!S) return;
  if (e.code === 'Escape' || e.code === 'KeyP') setPause(S.state === 'play');
  if (S.state === 'levelup') { const n = +e.key; if (n >= 1 && n <= S.choices.length) pick(S.choices[n - 1]); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });
cvs.addEventListener('pointerdown', e => {
  if (!S || S.state !== 'play') return;
  Object.assign(joy, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
  try { cvs.setPointerCapture(e.pointerId); } catch { }
});
cvs.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.on = false; joy.id = null; } };
cvs.addEventListener('pointerup', joyEnd); cvs.addEventListener('pointercancel', joyEnd);

// ---------- update ----------
let lastDt = 0.016;
function update(dt) {
  S.t += dt;
  const p = S.p;
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix--; if (keys.KeyD || keys.ArrowRight) ix++;
  if (keys.KeyW || keys.ArrowUp) iy--; if (keys.KeyS || keys.ArrowDown) iy++;
  if (joy.on) {
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
    if (d > 6) { const m = Math.min(1, d / 45); ix = dx / d * m; iy = dy / d * m; }
  }
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const sp = p.spd * p.spdMul;
  p.x += ix * sp * dt; p.y += iy * sp * dt;
  p.moving = il > 0.05;
  if (Math.abs(ix) > 0.1) p.face = ix > 0 ? 1 : -1;
  if (p.moving) {
    p.anim += dt * (0.6 + il);
    // body tilts toward the swim direction (in the sprite's own facing)
    const target = Math.atan2(iy, Math.abs(ix) < 0.01 ? 0.0001 : Math.abs(ix));
    p.ang += (target - p.ang) * Math.min(1, dt * 12);
    S.trail -= dt;
    if (S.trail <= 0) {   // bubble trail from the fins
      S.trail = 0.12;
      const bx = p.x - Math.cos(p.ang) * 8 * p.face, by = p.y - Math.sin(p.ang) * 8;
      bubble(bx, by);
    }
  } else {
    p.ang *= Math.max(0, 1 - dt * 8);
    S.trail -= dt;
    if (S.trail <= -1.2) { S.trail = 0; bubble(p.x + 2 * p.face, p.y - 7); }   // breath bubbles while treading water
  }
  if (p.inv > 0) p.inv -= dt;

  director(dt);
  gridBuild();
  updateWeapons(dt);
  updateEnemies(dt);
  updateShots(dt);
  updateZones(dt);
  updateGems(dt);
  updateItems();
  updateFx(dt);
  S.enemies = S.enemies.filter(e => !e.dead);

  if (p.hp <= 0) { p.hp = 0; endRun(false); return; }
  if (S.won) { endRun(true); return; }
  if (S.pendingLv > 0) openLevelUp();
}

function director(dt) {
  const t = S.t;
  S.spawnAcc += (t < FINAL_T ? 0.8 + t / 45 + 5 * (t / 300) ** 2 : 10) * dt;   // enemies per second grows over time
  while (S.spawnAcc >= 1) { S.spawnAcc -= 1; if (S.enemies.length < MAXE) spawnEnemy(pickType(t)); }
  if (t >= S.nextSwarm && t < FINAL_T) {                // ring swarm every minute
    S.nextSwarm += 60;
    const opts = t < 150 ? ['eel'] : t < 450 ? ['eel', 'jelly'] : ['eel', 'jelly', 'puffer'];
    const type = opts[(Math.random() * opts.length) | 0];
    const n = Math.min(40, 14 + Math.floor(t / 15)), R = Math.hypot(VW, VH) / 2 + 12;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; spawnEnemy(type, S.p.x + Math.cos(a) * R, S.p.y + Math.sin(a) * R); }
    banner('A swarm closes in!');
  }
  if (S.bossIdx < BOSS_TIMES.length && t >= BOSS_TIMES[S.bossIdx]) {
    S.bossIdx++; spawnEnemy('boss'); banner('The Elder Crab rises!'); sfx('boss');
  }
  if (S.eliteIdx < ELITE_TIMES.length && t >= ELITE_TIMES[S.eliteIdx]) {
    S.eliteIdx++;
    const type = t < 300 ? 'jelly' : t < 600 ? 'puffer' : 'shark';
    makeElite(spawnEnemy(type)); banner('An elite ' + ET[type].name + ' appears!');
  }
  if (!S.finalSpawned && t >= FINAL_T) {
    S.finalSpawned = true; spawnEnemy('queen'); banner('The Tide Mother wakes! Defeat her to surface.'); sfx('boss');
  }
}
function pickType(t) {
  const r = Math.random();
  if (t < 45) return 'crab';
  if (t < 150) return r < 0.6 ? 'crab' : 'eel';
  if (t < 240) return r < 0.4 ? 'crab' : r < 0.7 ? 'eel' : 'jelly';
  if (t < 420) return r < 0.25 ? 'crab' : r < 0.5 ? 'eel' : r < 0.8 ? 'jelly' : 'puffer';
  return r < 0.15 ? 'crab' : r < 0.4 ? 'eel' : r < 0.6 ? 'jelly' : r < 0.8 ? 'puffer' : 'shark';
}
function spawnEnemy(type, x, y) {
  const d = ET[type], p = S.p;
  if (x === undefined) {   // random point just outside the visible rectangle
    const hw = VW / 2 + 12 + (d.size ? 30 : 0), hh = VH / 2 + 12 + (d.size ? 30 : 0), r = Math.random() * (hw + hh) * 2;
    if (r < hw * 2) { x = p.x - hw + r; y = p.y + (Math.random() < 0.5 ? -hh : hh); }
    else { x = p.x + (Math.random() < 0.5 ? -hw : hw); y = p.y - hh + (r - hw * 2); }
  }
  const m = S.t / 300;
  const hp = d.final ? d.hp : d.hp * (1 + m * 1.5 + 1.5 * m ** 2.5) * (d.boss ? 1 + S.bossIdx * 0.5 : 1);
  const e = { type, d, x, y, hp, maxHp: hp, r: d.r, sz: d.size || 1, dmg: d.dmg, kx: 0, ky: 0, flash: 0, pc: 0, ic: 0, slow: 0, slowF: 1, dead: false, ph: Math.random() * 6.28, face: 1, dcd: rnd(1, 3), dash: 0, dx: 0, dy: 0, sum: 4 };
  S.enemies.push(e);
  return e;
}
function makeElite(e) { e.elite = true; e.hp *= 10; e.maxHp = e.hp; e.r *= 2; e.sz = 2; e.dmg *= 1.2; }

function nearestEnemy(x, y, maxD) {
  let best = null, bd = maxD * maxD;
  for (const e of S.enemies) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = e; } }
  return best;
}
function updateWeapons(dt) {
  const p = S.p;
  for (const id in p.w) {
    const l = p.w[id], st = WEAPONS[id].st(l), ws = S.wst[id], dmg = st.dmg * p.dmgMul;
    if (id === 'harpoon') {
      ws.cd -= dt;
      if (ws.cd > 0) continue;
      const tgt = nearestEnemy(p.x, p.y, Math.max(VW, VH) * 0.6);
      if (!tgt) { ws.cd = 0.1; continue; }
      ws.cd = st.cd * p.cdMul;
      const base = Math.atan2(tgt.y - p.y, tgt.x - p.x);
      for (let i = 0; i < st.n; i++) {
        const a = base + (i - (st.n - 1) / 2) * 0.18;
        S.shots.push({ kind: 'harpoon', evo: l === 6, x: p.x, y: p.y, vx: Math.cos(a) * st.spd, vy: Math.sin(a) * st.spd, a, dmg, pierce: st.pierce, life: 1.4, hit: new Set() });
      }
      sfx('shoot');
    } else if (id === 'pearls') {
      ws.ang += st.spin * dt; ws.pos = []; ws.sz = st.sz;
      for (let i = 0; i < st.n; i++) {
        const a = ws.ang + i / st.n * Math.PI * 2, x = p.x + Math.cos(a) * st.r, y = p.y + Math.sin(a) * st.r;
        ws.pos.push([x, y]);
        near(x, y, RMAX, e => {
          if (e.pc > 0) return;
          const dx = e.x - x, dy = e.y - y;
          if (dx * dx + dy * dy < (e.r + 3 * st.sz) ** 2) { e.pc = 0.45; hurt(e, dmg, dx * 4, dy * 4); }
        });
      }
    } else if (id === 'pulse') {
      ws.cd -= dt;
      if (ws.cd > 0) continue;
      ws.cd = st.cd * p.cdMul;
      S.rings.push({ x: p.x, y: p.y, max: st.r, life: 0.35, t: 0, evo: l === 6 });
      near(p.x, p.y, st.r + RMAX, e => {
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < st.r + e.r) hurt(e, dmg, dx / d * 160, dy / d * 160);
      });
      for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283; spark(p.x + Math.cos(a) * st.r * 0.6, p.y + Math.sin(a) * st.r * 0.6, '#bff4ff', Math.cos(a) * 40, Math.sin(a) * 40); }
      sfx('pulse');
    } else if (id === 'anchor') {
      ws.cd -= dt;
      if (ws.cd > 0) continue;
      ws.cd = st.cd * p.cdMul;
      const tgt = nearestEnemy(p.x, p.y, 200), base = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : Math.random() * 6.283;
      for (let i = 0; i < st.n; i++) S.shots.push({ kind: 'anchor', a: base + i * Math.PI * 2 / st.n, t: 0, T: 1.3, range: st.range, dmg, sz: st.sz, rot: 0, half: false, x: p.x, y: p.y, hit: new Set() });
      sfx('throw');
    } else if (id === 'coral') {
      ws.cd -= dt;
      if (ws.cd > 0) continue;
      ws.cd = st.cd * p.cdMul;
      const cand = S.enemies.filter(e => !e.dead && Math.abs(e.x - p.x) < VW / 2 && Math.abs(e.y - p.y) < VH / 2);
      for (let i = 0; i < st.n; i++) {
        let x = p.x + rnd(-80, 80), y = p.y + rnd(-60, 60);
        if (cand.length) { const e = cand[(Math.random() * cand.length) | 0]; x = e.x + rnd(-3, 3); y = e.y + rnd(-3, 3); }
        S.zones.push({ kind: 'coral', x, y, r: st.r, dmg, delay: 0.3 + i * 0.04, life: 0.8 + i * 0.04, sz: st.sz });
      }
    } else if (id === 'ink') {
      ws.cd -= dt;
      if (ws.cd > 0) continue;
      ws.cd = 0.4;
      S.zones.push({ kind: 'ink', x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3) + 4, r: st.r, dmg, life: st.life, max: st.life, slow: st.slow });
    }
  }
}

function updateEnemies(dt) {
  const p = S.p, far = Math.hypot(VW, VH) / 2 + 60, dmgScale = 1 + S.t / 400, decay = Math.pow(0.02, dt);
  for (const e of S.enemies) {
    if (e.dead) continue;
    const d = e.d, dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1;
    if (dist > far + (d.boss ? 80 : 0)) {          // left far behind: move it back in front of the player
      const a = Math.atan2(dy, dx) + rnd(-0.5, 0.5), R = far - 40 + (d.boss ? 40 : 0);
      e.x = p.x + Math.cos(a) * R; e.y = p.y + Math.sin(a) * R; continue;
    }
    let mx = dx / dist, my = dy / dist, sp = d.spd;
    if (e.type === 'jelly') {             // wobbly pulsing swim
      const w = Math.sin(S.t * 2 + e.ph) * 0.7; mx += -my * w; my += (dx / dist) * w;
      sp *= 0.8 + 0.5 * Math.max(0, Math.sin(S.t * 3 + e.ph));
    } else if (e.type === 'shark') {      // stalks, then dashes in a straight line
      e.dcd -= dt;
      if (e.dash > 0) { e.dash -= dt; mx = e.dx; my = e.dy; sp = 150; }
      else if (e.dcd <= 0 && dist < 140) { e.dash = 0.5; e.dcd = rnd(2.5, 3.5); e.dx = mx; e.dy = my; }
    } else if (d.final) {                 // the Tide Mother calls eels to her side
      e.sum -= dt;
      if (e.sum <= 0) { e.sum = 5; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; spawnEnemy('eel', e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40); } }
    }
    if (e.slow > 0) { e.slow -= dt; sp *= e.slowF; }
    e.x += mx * sp * dt + e.kx * dt; e.y += my * sp * dt + e.ky * dt;
    e.kx *= decay; e.ky *= decay;
    if (Math.abs(mx) > 0.2) e.face = mx > 0 ? 1 : -1;
    if (e.flash > 0) e.flash -= dt;
    if (e.pc > 0) e.pc -= dt;
    if (e.ic > 0) e.ic -= dt;
    if (!d.boss) near(e.x, e.y, e.r + 16, o => {   // keep foes from stacking
      if (o === e) return;
      const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy), m = e.r + o.r - 2;
      if (sd < m) { const f = (m - sd) / (sd || 1) * 0.35; e.x += (sd ? sx : rnd(-1, 1)) * f; e.y += (sd ? sy : rnd(-1, 1)) * f; }
    });
    if (dist < e.r + 5 && p.inv <= 0) {
      const dmg = Math.max(1, Math.round(e.dmg * dmgScale - p.armor));
      p.hp -= dmg; p.inv = 0.5; S.shake = 0.25;
      addText(p.x, p.y - 12, '-' + dmg, '#ff6b6b'); sfx('hurt');
    }
  }
}

function updateShots(dt) {
  const p = S.p;
  for (const s of S.shots) {
    let hr = 3;
    if (s.kind === 'harpoon') { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.evo) hr = 5; }
    else {   // anchor: out and back, always relative to the diver
      s.t += dt; const k = s.t / s.T, dd = Math.sin(Math.PI * Math.min(1, k)) * s.range;
      s.x = p.x + Math.cos(s.a) * dd; s.y = p.y + Math.sin(s.a) * dd; s.rot += dt * 12;
      if (!s.half && k >= 0.5) { s.half = true; s.hit.clear(); }
      hr = 6 * s.sz;
    }
    near(s.x, s.y, RMAX + hr, e => {
      if ((s.kind === 'harpoon' && s.pierce <= 0) || s.hit.has(e)) return;
      const dx = e.x - s.x, dy = e.y - s.y;
      if (dx * dx + dy * dy < (e.r + hr) ** 2) {
        s.hit.add(e);
        if (s.kind === 'harpoon') { s.pierce--; hurt(e, s.dmg, s.vx * 0.25, s.vy * 0.25); }
        else hurt(e, s.dmg, dx / (Math.hypot(dx, dy) || 1) * 120, dy / (Math.hypot(dx, dy) || 1) * 120);
      }
    });
  }
  S.shots = S.shots.filter(s => s.kind === 'harpoon' ? s.life > 0 && s.pierce > 0 : s.t < s.T);
}

function updateZones(dt) {
  for (const z of S.zones) {
    z.life -= dt;
    if (z.kind === 'coral') {
      if (z.delay > 0) {
        z.delay -= dt;
        if (z.delay <= 0) {
          near(z.x, z.y, z.r + RMAX, e => { if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) hurt(e, z.dmg, 0, 0); });
          for (let i = 0; i < 5; i++) spark(z.x, z.y, '#ffc0cf', rnd(-40, 40), rnd(-50, -10));
          sfx('spike');
        }
      }
    } else {   // ink
      near(z.x, z.y, z.r + RMAX, e => {
        if (Math.hypot(e.x - z.x, e.y - z.y) >= z.r + e.r * 0.5) return;
        e.slow = 0.2; e.slowF = z.slow;
        if (e.ic <= 0) { e.ic = 0.5; hurt(e, z.dmg, 0, 0); }
      });
    }
  }
  S.zones = S.zones.filter(z => z.life > 0);
}

function hurt(e, dmg, kx, ky) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = 0.08;
  if (e.sz === 1) { e.kx += kx || 0; e.ky += ky || 0; }
  addText(e.x + rnd(-3, 3), e.y - e.r - 2, Math.round(dmg));
  sfx('hit');
  if (e.hp <= 0) { e.dead = true; kill(e); }
}
function kill(e) {
  S.kills++;
  const d = e.d;
  for (let i = 0; i < (e.sz > 1 ? 30 : 7); i++) spark(e.x, e.y, d.col, rnd(-60, 60), rnd(-60, 60));
  if (d.final) { S.won = true; return; }
  if (d.boss || e.elite) {
    S.items.push({ type: 'chest', x: e.x, y: e.y });
    for (let i = 0; i < (d.boss ? 12 : 6); i++) dropGem(e.x + rnd(-24, 24), e.y + rnd(-24, 24), 5);
    banner('Treasure! Grab the chest.');
    return;
  }
  dropGem(e.x, e.y, d.xp);
  const r = Math.random();
  if (r < 0.012) S.items.push({ type: 'heart', x: e.x, y: e.y });
  else if (r < 0.016) S.items.push({ type: 'conch', x: e.x, y: e.y });
}
const tierOf = v => v >= 20 ? 2 : v >= 4 ? 1 : 0;
function dropGem(x, y, v) {
  if (S.gems.length >= 300) { const g = S.gems[(Math.random() * S.gems.length) | 0]; g.v += v; g.tier = tierOf(g.v); return; }
  S.gems.push({ x, y, v, tier: tierOf(v), mag: false, sp: 60 });
}
function updateGems(dt) {
  const p = S.p;
  for (const g of S.gems) {
    const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
    if (!g.mag && d < p.magnet) g.mag = true;
    if (g.mag) {
      g.sp = Math.min(420, g.sp + 500 * dt);
      const m = Math.min(d, g.sp * dt) / (d || 1); g.x += dx * m; g.y += dy * m;
      if (d < 7) { g.got = true; addXP(g.v); sfx('gem'); }
    }
  }
  S.gems = S.gems.filter(g => !g.got);
}
function addXP(v) {
  const p = S.p; p.xp += v;
  while (p.xp >= p.next) { p.xp -= p.next; p.lvl++; p.next = Math.floor(5 + (p.lvl - 1) * 3 + Math.pow(p.lvl - 1, 1.6)); S.pendingLv++; }
}
function updateItems() {
  const p = S.p;
  for (const it of S.items) {
    if (Math.hypot(p.x - it.x, p.y - it.y) > 12) continue;
    it.got = true;
    if (it.type === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 30); addText(p.x, p.y - 14, '+30', '#7dff9a'); sfx('level'); }
    else if (it.type === 'conch') { for (const g of S.gems) g.mag = true; banner('The conch calls all sea glass!'); sfx('level'); }
    else if (it.type === 'chest') { S.pendingLv++; S.forceEvo = true; banner('Treasure chest!'); sfx('chest'); }
  }
  S.items = S.items.filter(i => !i.got);
}

// ---------- effects ----------
function spark(x, y, col, vx, vy) { if (S.parts.length < 500) S.parts.push({ x, y, vx, vy, col, life: 0.4 }); }
function bubble(x, y) { if (S.parts.length < 500) S.parts.push({ x, y, vx: rnd(-6, 6), vy: rnd(-22, -12), col: 'bubble', life: 0.9, b: true }); }
function addText(x, y, s, col = '#fff') { if (S.texts.length > 60) S.texts.shift(); S.texts.push({ x, y, s: String(s), col, life: 0.6 }); }
function banner(t) { S.banner = { t, life: 2.8 }; }
function updateFx(dt) {
  const f = Math.pow(0.05, dt);
  for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; if (!q.b) { q.vx *= f; q.vy *= f; } q.life -= dt; }
  S.parts = S.parts.filter(q => q.life > 0);
  for (const r of S.rings) r.t += dt;
  S.rings = S.rings.filter(r => r.t < r.life);
  for (const t of S.texts) { t.y -= 18 * dt; t.life -= dt; }
  S.texts = S.texts.filter(t => t.life > 0);
  if (S.banner) { S.banner.life -= dt; if (S.banner.life <= 0) S.banner = null; }
  if (S.shake > 0) S.shake -= dt;
}
const bubbles = Array.from({ length: 28 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(1, 3.5), s: rnd(0.02, 0.07) }));
function updateAmbient(dt) { for (const b of bubbles) { b.y -= b.s * dt; if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); } } }

// ---------- draw ----------
let menuT = 0;
function drawSpr(img, x, y, flip, s = 1) {
  const w = img.width * s, h = img.height * s;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(img, Math.round(-w / 2), Math.round(y - h / 2), w, h); ctx.restore(); }
  else ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}
function shadow(x, y, w) { ctx.fillStyle = 'rgba(0,10,20,.3)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, 2); }
function drawDiver(p, T) {
  if (p.moving) {   // horizontal swimmer, tilted toward the swim direction, flutter kick
    const img = Math.floor(p.anim * 8) % 2 ? SPR.swimA : SPR.swimB;
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(T * 6) * 0.6);
    if (p.face < 0) ctx.scale(-1, 1);
    ctx.rotate(p.ang);
    ctx.drawImage(img, -9, -3);
    ctx.restore();
  } else {          // upright, treading water with a slow bob
    const img = Math.floor(T * 2.5) % 2 ? SPR.idleA : SPR.idleB;
    drawSpr(img, p.x, p.y + Math.sin(T * 2.5) * 1.2, p.face < 0);
  }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0e3b50'; ctx.fillRect(0, 0, cvs.width, cvs.height);
  const p = S ? S.p : { x: menuT * 14, y: menuT * 5 };
  let sx = 0, sy = 0; if (S && S.shake > 0) { sx = rnd(-2, 2); sy = rnd(-2, 2); }
  const cx = p.x - VW / 2 + sx, cy = p.y - VH / 2 + sy;
  ctx.setTransform(SC, 0, 0, SC, -cx * SC, -cy * SC);
  const T = S ? S.t : menuT;

  // seafloor decoration, stable per cell
  const C = 40;
  for (let i = Math.floor(cx / C) - 1; i <= Math.floor((cx + VW) / C) + 1; i++) for (let j = Math.floor(cy / C) - 1; j <= Math.floor((cy + VH) / C) + 1; j++) {
    const h = hash(i, j), x = i * C + hash(i + 7, j) * C, y = j * C + hash(i, j + 7) * C;
    if (h < 0.09) { ctx.save(); ctx.translate(x, y + 10); ctx.transform(1, 0, Math.sin(T * 1.5 + i) * 0.15, 1, 0, 0); ctx.drawImage(SPR.weed, -2, -10); ctx.restore(); }
    else if (h < 0.16) drawSpr(SPR.rock, x, y);
    else if (h < 0.19) drawSpr(SPR.star, x, y);
    else if (h < 0.23) drawSpr(SPR.shell, x, y);
    else if (h < 0.6) { ctx.fillStyle = h < 0.4 ? '#134a62' : '#0b3245'; ctx.fillRect(Math.round(x), Math.round(y), 3, 1); ctx.fillRect(Math.round(x) + 5, Math.round(y) + 2, 2, 1); }
  }
  if (!S) { drawScreen(); return; }

  // ground layer: ink clouds and coral warnings
  for (const z of S.zones) {
    if (z.kind === 'ink') {
      const a = Math.min(1, z.life / 0.5, (z.max - z.life) / 0.2 + 0.3);
      ctx.fillStyle = `rgba(28,14,48,${0.55 * a})`; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(90,58,138,${0.35 * a})`; ctx.beginPath(); ctx.arc(z.x - z.r * 0.3, z.y - z.r * 0.3, z.r * 0.45, 0, 7); ctx.fill();
    } else if (z.delay > 0) {
      ctx.strokeStyle = 'rgba(255,111,143,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (1 - z.delay), 0, 7); ctx.stroke();
    }
  }
  for (const g of S.gems) drawSpr(SPR['gem' + g.tier], g.x, g.y);
  for (const it of S.items) {
    const bob = Math.sin(T * 4) * 1.5;
    if (it.type === 'chest') { ctx.fillStyle = 'rgba(255,211,77,.18)'; ctx.beginPath(); ctx.arc(it.x, it.y, 10 + Math.sin(T * 5) * 2, 0, 7); ctx.fill(); }
    drawSpr(SPR[it.type], it.x, it.y + bob);
  }
  for (const e of S.enemies) {
    const d = e.d, s = e.sz;
    let img = d.spr;
    if (img === 'crab') img = Math.floor(T * 6 + e.ph) % 2 ? 'crabA' : 'crabB';
    else if (img === 'jelly') img = Math.floor(T * 3 + e.ph) % 2 ? 'jellyA' : 'jellyB';
    const warn = e.type === 'shark' && e.dash <= 0 && e.dcd < 0.35 && Math.floor(T * 20) % 2;
    const white = e.flash > 0 || warn;
    if (e.elite) { ctx.fillStyle = 'rgba(255,211,77,.22)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.4, 0, 7); ctx.fill(); }
    shadow(e.x, e.y + 4 * s, 8 * s);
    const yy = e.type === 'eel' ? e.y + Math.sin(T * 8 + e.ph) : d.final ? e.y + Math.sin(T * 1.5) * 3 : e.y;
    if (e.type === 'jelly') ctx.globalAlpha = 0.85;
    drawSpr(SPR[img + (white ? 'W' : '')], e.x, yy, d.flip && e.face > 0, s);
    ctx.globalAlpha = 1;
    if (e.sz > 1 && !d.boss) { ctx.fillStyle = '#300'; ctx.fillRect(e.x - 12, e.y - e.r - 6, 24, 2); ctx.fillStyle = '#ffd34d'; ctx.fillRect(e.x - 12, e.y - e.r - 6, 24 * Math.max(0, e.hp / e.maxHp), 2); }
  }
  // player
  const pl = S.p;
  shadow(pl.x, pl.y + 7, 10);
  if (!(pl.inv > 0 && Math.floor(pl.inv * 20) % 2)) drawDiver(pl, T);
  ctx.fillStyle = '#300'; ctx.fillRect(Math.round(pl.x - 8), Math.round(pl.y + 10), 16, 2);
  ctx.fillStyle = '#5dffa0'; ctx.fillRect(Math.round(pl.x - 8), Math.round(pl.y + 10), Math.round(16 * pl.hp / pl.maxHp), 2);
  // weapons
  for (const z of S.zones) if (z.kind === 'coral' && z.delay <= 0) {
    const k = Math.min(1, (0.5 - z.life) > 0 ? z.life / 0.3 : 1);
    ctx.globalAlpha = Math.max(0, k); drawSpr(SPR.coral, z.x, z.y - 3 * z.sz, false, z.sz); ctx.globalAlpha = 1;
  }
  if (S.p.w.pearls) for (const [x, y] of S.wst.pearls.pos) drawSpr(SPR.pearl, x, y, false, S.wst.pearls.sz);
  for (const s of S.shots) {
    ctx.save(); ctx.translate(s.x, s.y);
    if (s.kind === 'anchor') { ctx.rotate(s.rot); const w = 9 * s.sz; ctx.drawImage(SPR.anchor, -w / 2, -w / 2, w, w); }
    else {
      ctx.rotate(s.a);
      if (s.evo) { ctx.fillStyle = '#fff6d8'; ctx.fillRect(-14, -1, 14, 2); ctx.fillStyle = '#ffd34d'; ctx.fillRect(0, -1.5, 5, 3); }
      else { ctx.fillStyle = '#b07a42'; ctx.fillRect(-9, -0.5, 7, 1); ctx.fillStyle = '#e6eef2'; ctx.fillRect(-2, -0.5, 4, 1); ctx.fillRect(2, -1, 2, 2); }
    }
    ctx.restore();
  }
  for (const r of S.rings) {
    const k = r.t / r.life;
    ctx.strokeStyle = r.evo ? `rgba(120,200,255,${1 - k})` : `rgba(191,244,255,${1 - k})`; ctx.lineWidth = r.evo ? 3 : 2;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.max * (0.3 + 0.7 * Math.sqrt(k)), 0, 7); ctx.stroke();
  }
  for (const q of S.parts) {
    if (q.b) { ctx.strokeStyle = `rgba(200,245,255,${Math.min(0.8, q.life)})`; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(q.x, q.y, 1.2, 0, 7); ctx.stroke(); continue; }
    ctx.fillStyle = q.col; ctx.globalAlpha = Math.min(1, q.life * 4); ctx.fillRect(Math.round(q.x), Math.round(q.y), 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 7px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 2; ctx.strokeStyle = '#06202f';
  for (const t of S.texts) { ctx.globalAlpha = Math.min(1, t.life * 3); ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.col; ctx.fillText(t.s, t.x, t.y); }
  ctx.globalAlpha = 1;
  drawScreen(cx, cy);
}

function drawScreen(cx, cy) {
  const w = cvs.width / DPR, h = cvs.height / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // drifting bubbles
  ctx.strokeStyle = 'rgba(191,244,255,.35)'; ctx.lineWidth = 1;
  for (const b of bubbles) { ctx.beginPath(); ctx.arc(b.x * w + Math.sin(menuT * 2 + b.r * 9) * 4, b.y * h, b.r * 1.5, 0, 7); ctx.stroke(); }
  // depth vignette (gets darker as the run goes deeper)
  const deep = S ? Math.min(1, S.t / FINAL_T) : 0;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.3 - deep * 0.1), w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(2,14,24,0)'); g.addColorStop(1, `rgba(2,14,24,${0.75 + deep * 0.15})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (!S) return;
  const k = SC / DPR;   // world px -> css px
  // arrow to an off-screen chest
  for (const it of S.items) {
    if (it.type !== 'chest') continue;
    const x = (it.x - cx) * k, y = (it.y - cy) * k;
    if (x > 0 && x < w && y > 0 && y < h) continue;
    const a = Math.atan2(y - h / 2, x - w / 2), ex = Math.min(w - 24, Math.max(24, x)), ey = Math.min(h - 24, Math.max(60, y));
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.fill(); ctx.restore();
  }
  // boss bar
  const boss = S.enemies.find(e => e.d.final) || S.enemies.find(e => e.d.boss);
  if (boss) {
    const bw = Math.min(320, w - 40), bx = (w - bw) / 2, by = 78;
    ctx.fillStyle = '#06202f'; ctx.fillRect(bx - 2, by - 2, bw + 4, 12);
    ctx.fillStyle = boss.d.final ? '#b06aff' : '#ff5a3d'; ctx.fillRect(bx, by, bw * Math.max(0, boss.hp / boss.maxHp), 8);
    ctx.font = 'bold 12px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(boss.d.name.toUpperCase(), w / 2, by + 24);
  }
  if (S.banner) {
    ctx.globalAlpha = Math.min(1, S.banner.life * 2);
    ctx.font = `bold ${w < 500 ? 14 : 18}px ui-monospace, Consolas, monospace`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#06202f'; ctx.strokeText(S.banner.t, w / 2, h * 0.28);
    ctx.fillStyle = '#f2c230'; ctx.fillText(S.banner.t, w / 2, h * 0.28);
    ctx.globalAlpha = 1;
  }
  if (joy.on && S.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 45, 0, 7); ctx.stroke();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), m = Math.min(d, 45) / (d || 1);
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(joy.ox + dx * m, joy.oy + dy * m, 18, 0, 7); ctx.fill();
  }
}

// ---------- UI ----------
const show = id => $(id).classList.remove('hidden'), hide = id => $(id).classList.add('hidden');
const wname = id => S.p.w[id] === 6 ? WEAPONS[id].evo.name : WEAPONS[id].name;
function rollChoices() {
  const p = S.p, pool = [], evos = [];
  const nw = Object.keys(p.w).length, np = Object.keys(p.ps).length;
  for (const id in WEAPONS) {
    const l = p.w[id] || 0, W = WEAPONS[id];
    if (l === MAXW && p.ps[W.evo.need]) evos.push({ kind: 'e', id, name: W.evo.name, tag: 'EVOLVE', desc: W.evo.info, wt: 4 });
    if (l >= MAXW || (!l && nw >= WSLOTS)) continue;
    const desc = l ? W.info[l] : `${W.info[0]} <i>Evolves with ${PASSIVES[W.evo.need].name}.</i>`;
    pool.push({ kind: 'w', id, name: W.name, tag: l ? 'Lv ' + (l + 1) : 'NEW', desc, wt: l ? 1 : 1.3 });
  }
  for (const id in PASSIVES) {
    const l = p.ps[id] || 0; if (l >= MAXP || (!l && np >= PSLOTS)) continue;
    const desc = l ? PASSIVES[id].info : `${PASSIVES[id].info}. <i>Evolves ${WEAPONS[evoOf(id)].name}.</i>`;
    pool.push({ kind: 'p', id, name: PASSIVES[id].name, tag: l ? 'Lv ' + (l + 1) : 'NEW', desc, wt: 1 });
  }
  const out = [];
  if (S.forceEvo && evos.length) out.push(evos.splice((Math.random() * evos.length) | 0, 1)[0]);
  S.forceEvo = false;
  // evolutions come only from treasure chests
  while (out.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((a, c) => a + c.wt, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].wt; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0]);
  }
  if (!out.length) out.push({ kind: 'h', id: 'heal', name: 'Fresh Air', tag: '', desc: 'Recover 30 breath.' });
  return out;
}
function openLevelUp() {
  S.state = 'levelup'; joy.on = false;
  S.choices = rollChoices(); S.luAt = performance.now();
  const box = $('cards'); box.innerHTML = '';
  S.choices.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'card' + (c.kind === 'e' ? ' evo' : '');
    b.innerHTML = `<img src="${ICON_URL[c.id]}" alt=""><div><div class="cname">${c.name}<span class="tag">${c.tag}</span></div><div class="cdesc">${c.desc}</div></div><kbd>${i + 1}</kbd>`;
    b.onclick = () => pick(c);
    box.appendChild(b);
  });
  show('levelup'); sfx('level');
}
function pick(c) {
  if (S.state !== 'levelup' || performance.now() - S.luAt < 300) return;   // ignore stray taps
  const p = S.p;
  if (c.kind === 'w') p.w[c.id] = (p.w[c.id] || 0) + 1;
  else if (c.kind === 'e') { p.w[c.id] = 6; banner(c.name + '!'); sfx('evolve'); }
  else if (c.kind === 'p') { p.ps[c.id] = (p.ps[c.id] || 0) + 1; PASSIVES[c.id].apply(p); }
  else p.hp = Math.min(p.maxHp, p.hp + 30);
  S.pendingLv--; hide('levelup'); renderInv();
  if (S.pendingLv > 0) openLevelUp(); else S.state = 'play';
}
function renderInv() {
  const p = S.p, items = [];
  for (const id in p.w) items.push(`<img src="${ICON_URL[id]}" class="${p.w[id] === 6 ? 'evo' : ''}" alt="">`);
  for (const id in p.ps) items.push(`<img src="${ICON_URL[id]}" alt="">`);
  $('inv').innerHTML = items.join('');
}
function buildHTML() {
  const p = S.p, items = [];
  for (const id in p.w) items.push(`<div><img src="${ICON_URL[id]}" alt="">${wname(id)} ${p.w[id] === 6 ? '★' : p.w[id]}</div>`);
  for (const id in p.ps) items.push(`<div><img src="${ICON_URL[id]}" alt="">${PASSIVES[id].name} ${p.ps[id]}</div>`);
  return items.join('') + '<p class="hint full">Evolve: weapon at level 5 + its partner item, then open a chest.</p>';
}
function setPause(on) {
  if (!S) return;
  if (on && S.state === 'play') { S.state = 'pause'; joy.on = false; $('build').innerHTML = buildHTML(); show('pause'); }
  else if (!on && S.state === 'pause') { S.state = 'play'; hide('pause'); }
}
function getBest() { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } }
function endRun(won) {
  S.state = 'end'; joy.on = false;
  const best = Math.max(getBest(), S.t);
  try { localStorage.setItem(BEST_KEY, String(best)); } catch { }
  $('endtitle').textContent = won ? 'You surfaced with the pearls!' : 'Out of breath';
  $('stats').innerHTML = `Time <b>${fmt(S.t)}</b><br>Level <b>${S.p.lvl}</b><br>Foes defeated <b>${S.kills}</b><br>Best time <b>${fmt(best)}</b>`;
  hide('hud'); hide('pause'); hide('levelup'); show('end');
  sfx(won ? 'chest' : 'die');
}
function startRun() {
  audioInit();
  newRun(); hudCache = {}; renderInv();
  hide('menu'); hide('end'); show('hud');
}
$('start').onclick = startRun;
$('again').onclick = startRun;
$('pausebtn').onclick = () => setPause(true);
$('mutebtn').onclick = () => { audioInit(); setMute(!AU.muted); };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { audioInit(); setMute(!AU.muted); };
$('resume').onclick = () => setPause(false);
$('quit').onclick = () => { if (S) endRun(false); };
if (getBest()) $('bestline').textContent = 'Best time: ' + fmt(getBest());
setMute(AU.muted);

let hudCache = {};
function setT(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHUD() {
  if (!S) return;
  const p = S.p;
  setT('lvl', 'LV ' + p.lvl); setT('timer', fmt(S.t)); setT('kills', String(S.kills));
  $('xpfill').style.width = (p.xp / p.next * 100).toFixed(1) + '%';
}

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; lastDt = dt;
  menuT += dt;
  if (S && S.state === 'play') update(dt);
  updateAmbient(dt);
  musicTick();
  draw();
  updateHUD();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
