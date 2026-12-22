// =====================================================================
//  소리: 배경음악과 효과음을 코드로 합성 (음원 파일 없음, 8비트 서부극 느낌)
//  AUDIO.music('title'|'saloon'|'showdown'|null)  AUDIO.sfx(이름)
// =====================================================================
(function (root) {
'use strict';
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12);
}
const up = (f, semi) => f * Math.pow(2, semi / 12);

// ===================== 악보 (오리지널) =====================
// 한 마디 = 8분음표 8개. '-' 늘임, '.' 쉼. 화음은 [근음, 단조 여부]
const SONGS = {
  title: { bpm: 96, bass: 'x...x.x.x...x.x.', kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x...x.', lead: 0.5, leadV: 0.55,
    bars: [
      ['A2', 1, 'E5 - - A5 - - B5 C6'], ['A2', 1, 'B5 - A5 - E5 - - -'], ['F2', 0, 'F5 - - A5 - C6 B5 A5'], ['E2', 0, 'G#5 - - - E5 - - .'],
      ['A2', 1, 'A5 - C6 E6 - D6 C6 B5'], ['D3', 1, 'A5 - - F5 - A5 D6 -'], ['E2', 0, 'B5 - G#5 - E5 - D5 -'], ['A2', 1, 'A4 - - - . . . .']] },
  saloon: { bpm: 126, bass: 'x.xxx.xxx.xxx.xx', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', lead: 0.25, leadV: 0.45,
    bars: [
      ['E3', 1, 'E5 . G5 . B5 - A5 G5'], ['D3', 0, 'F#5 - A5 - D6 - - .'], ['C3', 0, 'E5 - G5 C6 - B5 A5 G5'], ['B2', 0, 'F#5 - - D#5 B4 - - .'],
      ['E3', 1, 'B5 - B5 - A5 G5 A5 B5'], ['A2', 1, 'C6 - B5 A5 - E5 - .'], ['B2', 0, 'D#5 - F#5 - A5 - B5 -'], ['E3', 1, 'E5 - - - . . . .'],
      ['G3', 0, 'D6 - B5 - G5 - B5 D6'], ['D3', 0, 'A5 - F#5 - D5 - F#5 A5'], ['A2', 1, 'C6 - B5 A5 E5 - A5 -'], ['B2', 0, 'B5 - - - F#5 - - .'],
      ['C3', 0, 'G5 - E5 - C5 - E5 G5'], ['A2', 1, 'A5 - C6 - E6 - D6 C6'], ['B2', 0, 'B5 - A5 - F#5 - D#5 -'], ['E3', 1, 'E5 - - - B4 - - .']] },
  showdown: { bpm: 150, bass: 'xxxxxxxxxxxxxxxx', kick: 'x..x..x.x..x..x.', snare: '....x.......x.xx', hat: 'xxxxxxxxxxxxxxxx', lead: 0.25, leadV: 0.5,
    bars: [
      ['D3', 1, 'D5 . D5 . F5 - E5 D5'], ['Bb2', 0, 'F5 - - D5 Bb4 - - .'], ['C3', 0, 'E5 . E5 . G5 - F5 E5'], ['A2', 0, 'C#5 - E5 - A5 - - .'],
      ['D3', 1, 'A5 - G5 F5 - E5 F5 D5'], ['G2', 1, 'Bb5 - A5 G5 - D5 - .'], ['A2', 0, 'A5 - C#6 - E6 - D6 C#6'], ['D3', 1, 'D6 - - - A5 - - .']] },
};
Object.values(SONGS).forEach((s) => (s.bars = s.bars.map(([r, m, l]) => ({ root: freq(r), minor: m, lead: l.split(' ') }))));

// ===================== 합성기 =====================
function synth(ctx, out) {
  const waves = {};
  const wave = (duty) => {
    if (!waves[duty]) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty) * (1 - k / n * 0.5); waves[duty] = ctx.createPeriodicWave(re, im); }
    return waves[duty];
  };
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0, v = 0; i < nd.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; nd[i] = v; }
  // f: 시작 음, to: 끝 음(미끄러짐), d: 길이, w: 파형(0.125~0.5 펄스 또는 'triangle' 등), v: 크기
  function tone(t, f, d, o = {}) {
    const a = ctx.createOscillator(), g = ctx.createGain(), v = o.v === undefined ? 0.3 : o.v;
    if (typeof o.w === 'string') a.type = o.w; else a.setPeriodicWave(wave(o.w || 0.5));
    a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.004));
    if (o.hold) g.gain.setValueAtTime(v, t + d * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    a.connect(g); g.connect(o.out || out); a.start(t); a.stop(t + d + 0.02);
  }
  function noise(t, d, o = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter();
    s.buffer = nb; s.loop = true; s.playbackRate.value = o.r || 1;
    q.type = o.type || 'highpass'; q.frequency.setValueAtTime(o.f || 2000, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d); q.Q.value = o.q || 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.v || 0.2, t + (o.a || 0.002)); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(q); q.connect(g); g.connect(o.out || out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  return { tone, noise };
}

// 16분음표 한 칸 연주
function playStep(sy, song, step, t) {
  const bar = song.bars[(step >> 4) % song.bars.length], i = step & 15, s16 = 15 / song.bpm, third = bar.minor ? 3 : 4;
  if (song.bass[i] === 'x') sy.tone(t, i % 8 === 6 ? bar.root : bar.root / 2, s16 * 1.7, { w: 'triangle', v: 0.62 });
  const arp = [0, third, 7, 12, 7, third, 12, 7][i % 8];
  sy.tone(t, up(bar.root * 2, arp), s16 * 0.9, { w: 0.125, v: 0.1 });
  if (i % 2 === 0) {
    const n = bar.lead[i >> 1];
    if (n !== '-' && n !== '.') {
      let len = 1; while (bar.lead[(i >> 1) + len] === '-') len++;
      const d = len * s16 * 2 * 0.95, f = freq(n);
      sy.tone(t, f, d, { w: song.lead, v: song.leadV * 0.42, hold: 0.55 }); sy.tone(t + s16 * 1.5, f, d * 0.8, { w: 0.125, v: song.leadV * 0.1 });   // 메아리
    }
  }
  if (song.kick[i] === 'x') sy.tone(t, 150, 0.13, { w: 'sine', to: 42, v: 0.85 });
  if (song.snare[i] === 'x') { sy.noise(t, 0.12, { f: 1500, v: 0.32 }); sy.tone(t, 210, 0.07, { w: 'triangle', to: 120, v: 0.25 }); }
  if (song.hat[i] === 'x') sy.noise(t, 0.035, { f: 7000, v: i % 4 === 2 ? 0.13 : 0.07 });
}

// 16분음표 한 칸 연주
function playStep(sy, song, step, t) {
  const bar = song.bars[(step >> 4) % song.bars.length], i = step & 15, s16 = 15 / song.bpm, third = bar.minor ? 3 : 4;
  if (song.bass[i] === 'x') sy.tone(t, i % 8 === 6 ? bar.root : bar.root / 2, s16 * 1.7, { w: 'triangle', v: 0.62 });
  const arp = [0, third, 7, 12, 7, third, 12, 7][i % 8];
  sy.tone(t, up(bar.root * 2, arp), s16 * 0.9, { w: 0.125, v: 0.1 });
  if (i % 2 === 0) {
    const n = bar.lead[i >> 1];
    if (n !== '-' && n !== '.') {
      let len = 1; while (bar.lead[(i >> 1) + len] === '-') len++;
      const d = len * s16 * 2 * 0.95, f = freq(n);
      sy.tone(t, f, d, { w: song.lead, v: song.leadV * 0.42, hold: 0.55 }); sy.tone(t + s16 * 1.5, f, d * 0.8, { w: 0.125, v: song.leadV * 0.1 });   // 메아리
    }
  }
  if (song.kick[i] === 'x') sy.tone(t, 150, 0.13, { w: 'sine', to: 42, v: 0.85 });
  if (song.snare[i] === 'x') { sy.noise(t, 0.12, { f: 1500, v: 0.32 }); sy.tone(t, 210, 0.07, { w: 'triangle', to: 120, v: 0.25 }); }
  if (song.hat[i] === 'x') sy.noise(t, 0.035, { f: 7000, v: i % 4 === 2 ? 0.13 : 0.07 });
}

// ===================== 효과음 =====================
const seq = (sy, t, notes, gap, d, o) => notes.forEach((n, i) => n && sy.tone(t + i * gap, freq(n), d, o));
const gun = (s, t, v = 1) => { s.noise(t, 0.22, { f: 2600, to: 300, v: 0.55 * v, type: 'lowpass', r: 0.8 }); s.tone(t, 180, 0.16, { w: 'square', to: 40, v: 0.45 * v }); s.noise(t, 0.04, { f: 5000, v: 0.3 * v }); };
const SFX = {
  click: (s, t) => s.tone(t, 880, 0.04, { w: 0.25, v: 0.12, to: 1200 }),
  card: (s, t) => { s.noise(t, 0.06, { f: 3000, to: 6000, v: 0.14, type: 'bandpass', q: 1.5 }); s.tone(t, 600, 0.05, { w: 0.25, v: 0.07, to: 900 }); },
  draw: (s, t) => { for (let i = 0; i < 3; i++) s.noise(t + i * 0.06, 0.05, { f: 2500, to: 5500, v: 0.12, type: 'bandpass', q: 1.5 }); },
  deny: (s, t) => { s.tone(t, 180, 0.12, { w: 0.5, v: 0.2 }); s.tone(t + 0.1, 130, 0.16, { w: 0.5, v: 0.2 }); },
  gun: (s, t) => gun(s, t),
  spray: (s, t) => { for (let i = 0; i < 6; i++) gun(s, t + i * 0.09, 0.7); },
  ricochet: (s, t) => { s.tone(t, 1800, 0.32, { w: 0.125, v: 0.14, to: 3800 }); s.noise(t, 0.05, { f: 4000, v: 0.12 }); },
  clang: (s, t) => { [523, 1109, 1661].forEach((f) => s.tone(t, f, 0.35, { w: 'square', v: 0.07 })); s.noise(t, 0.05, { f: 3000, v: 0.2 }); },
  hurt: (s, t) => { s.noise(t, 0.08, { f: 900, v: 0.25, type: 'lowpass' }); s.tone(t, 220, 0.18, { w: 0.5, to: 90, v: 0.2 }); },
  die: (s, t) => { seq(s, t, ['A4', 'F4', 'D4'], 0.16, 0.2, { w: 0.5, v: 0.18 }); s.tone(t + 0.48, 146, 0.6, { w: 'triangle', v: 0.4, to: 70 }); },
  heal: (s, t) => { s.tone(t, 659, 0.09, { w: 'triangle', v: 0.18 }); s.tone(t + 0.07, 988, 0.16, { w: 'triangle', v: 0.18 }); s.tone(t + 0.14, 1319, 0.2, { w: 'triangle', v: 0.14 }); },
  coin: (s, t) => { s.tone(t, 988, 0.07, { w: 0.5, v: 0.2 }); s.tone(t + 0.07, 1319, 0.3, { w: 0.5, v: 0.2 }); },
  equip: (s, t) => { s.tone(t, 300, 0.05, { w: 'square', v: 0.18, to: 200 }); s.noise(t + 0.06, 0.04, { f: 1800, v: 0.2, type: 'bandpass' }); s.tone(t + 0.06, 700, 0.06, { w: 0.25, v: 0.12 }); },
  swipe: (s, t) => s.noise(t, 0.16, { f: 800, to: 4000, v: 0.2, type: 'bandpass', q: 2 }),
  jail: (s, t) => { [0, 0.12].forEach((d) => { s.tone(t + d, 160, 0.2, { w: 'square', v: 0.22, to: 120 }); s.noise(t + d, 0.06, { f: 2500, v: 0.25, type: 'bandpass' }); }); },
  wind: (s, t) => { s.noise(t, 1.1, { f: 400, to: 1800, v: 0.22, type: 'bandpass', q: 4, a: 0.3 }); s.noise(t + 0.4, 0.7, { f: 1800, to: 500, v: 0.16, type: 'bandpass', q: 4, a: 0.2 }); },
  duel: (s, t) => { s.tone(t, 1175, 0.35, { w: 'sine', v: 0.2, to: 1568 }); s.tone(t + 0.38, 1568, 0.5, { w: 'sine', v: 0.18, to: 1047 }); },
  fuse: (s, t) => s.noise(t, 0.4, { f: 5000, v: 0.08, type: 'highpass' }),
  boom: (s, t) => { s.noise(t, 0.7, { f: 1600, to: 80, v: 0.7, type: 'lowpass', r: 0.6 }); s.tone(t, 110, 0.5, { w: 'sine', to: 30, v: 0.7 }); },
  flip: (s, t) => { s.noise(t, 0.05, { f: 4000, v: 0.1 }); s.tone(t + 0.04, 1047, 0.08, { w: 0.25, v: 0.08 }); },
  good: (s, t) => seq(s, t, ['C6', 'G6'], 0.07, 0.12, { w: 0.25, v: 0.14 }),
  bad: (s, t) => seq(s, t, ['E5', 'C5'], 0.09, 0.14, { w: 0.5, v: 0.13 }),
  myturn: (s, t) => seq(s, t, ['E5', 'A5', 'C#6'], 0.07, 0.14, { w: 0.25, v: 0.16 }),
  start: (s, t) => { gun(s, t); seq(s, t + 0.25, ['A4', 'E5', 'A5'], 0.1, 0.2, { w: 0.25, v: 0.2 }); },
  victory: (s, t) => { seq(s, t, ['E5', 'E5', 'E5', 'A5', '', 'G5', 'A5', 'C#6'], 0.12, 0.2, { w: 0.25, v: 0.26 }); ['A4', 'C#5', 'E5', 'A5'].forEach((n) => s.tone(t + 1.0, freq(n), 1.1, { w: 0.25, v: 0.14, hold: 0.5 })); seq(s, t, ['A2', '', '', 'D3', '', 'E3', '', 'A2'], 0.12, 0.3, { w: 'triangle', v: 0.6 }); },
  defeat: (s, t) => { seq(s, t, ['E5', 'D5', 'C5', 'B4', 'A4'], 0.22, 0.32, { w: 0.5, v: 0.2 }); s.tone(t + 1.1, 110, 1.1, { w: 'triangle', v: 0.6, to: 82 }); },
};

// ===================== 재생 관리 =====================
let ctx = null, sy = null, sySfx = null, bus = {}, want = null, cur = null, step = 0, next = 0, timer = 0, duckT = 0;
const KEY = 'wild-gunslingers-sound', set = { bgm: 2, sfx: 2 };             // 0 끔, 1 작게, 2 보통
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장 불가 환경 */ }
const VOL = { bgm: [0, 0.1, 0.22], sfx: [0, 0.28, 0.6] }, lastAt = {};

function unlock() {                               // 브라우저 정책: 첫 터치 이후에만 소리를 낼 수 있음
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
  if (!ctx) {
    ctx = new AC(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.connect(ctx.destination);
    ['bgm', 'sfx'].forEach((k) => { bus[k] = ctx.createGain(); bus[k].gain.value = VOL[k][set[k]]; bus[k].connect(lim); });
    sy = synth(ctx, bus.bgm); sySfx = synth(ctx, bus.sfx);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  if (want !== cur) startSong();
}
function startSong() {
  cur = want; step = 0; clearInterval(timer); timer = 0;
  if (bus.song) { const g = bus.song; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.06); setTimeout(() => g.disconnect(), 600); bus.song = null; }
  if (!cur) return;
  bus.song = ctx.createGain(); bus.song.connect(bus.bgm); sy = synth(ctx, bus.song);
  next = ctx.currentTime + 0.12; timer = setInterval(pump, 60);
}
function pump() {
  if (!cur || ctx.state !== 'running' || !set.bgm) { next = ctx.currentTime + 0.1; return; }
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;               // 탭이 잠들었다 깨어난 경우
  while (next < ctx.currentTime + 0.25) { playStep(sy, SONGS[cur], step++, next); next += 15 / SONGS[cur].bpm; }
}
const AUDIO = {
  music(name) { want = name; if (ctx && want !== cur) startSong(); },
  sfx(name, k, gap = 0) {
    if (!ctx || !set.sfx || ctx.state !== 'running') return;
    const t = ctx.currentTime; if (gap && t - (lastAt[name] || -9) < gap) return;
    lastAt[name] = t; SFX[name](sySfx, t + 0.005, k);
  },
  get: (k) => set[k],
  cycle(k) { AUDIO.put(k, (set[k] + 2) % 3); },
  put(k, v) { set[k] = v; try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* 무시 */ } if (ctx) { bus[k].gain.cancelScheduledValues(ctx.currentTime); bus[k].gain.setTargetAtTime(VOL[k][v], ctx.currentTime, 0.03); } },
  _test: { synth, playStep, SONGS, SFX },
};
if (root.document) {
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach((n) => document.addEventListener(n, unlock, true));
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });
}
root.AUDIO = AUDIO;
})(window);
