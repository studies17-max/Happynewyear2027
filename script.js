'use strict';
const $ = id => document.getElementById(id);
const bg = $('bg'), fx = $('fx'), b = bg.getContext('2d'), c = fx.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, d) => a + Math.random() * (d - a);
let W, H, dpr, stars = [], embers = [], confetti = [], rockets = [], parts = [], flashes = [];

/* ---------- setup ---------- */
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  for (const cv of [bg, fx]) { cv.width = W * dpr; cv.height = H * dpr; }
  b.setTransform(dpr, 0, 0, dpr, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: Math.round(W * H / 4500) }, () => ({ x: Math.random() * W, y: Math.random() * H * .9, r: rnd(.2, 1.4), p: rnd(0, 6), s: rnd(.6, 2) }));
  embers = Array.from({ length: W < 700 ? 35 : 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(.8, 2.4), vy: rnd(.15, .6), p: rnd(0, 6) }));
}
resize(); addEventListener('resize', resize);

/* ---------- fireworks ---------- */
const palette = () => {
  const r = Math.random();
  if (r < .45) return [rnd(40, 50), 100, 62];   // gold
  if (r < .75) return [rnd(22, 32), 100, 58];   // orange
  if (r < .85) return [48, 30, 92];             // champagne white
  return [[0, 350, 190, 280, 140][Math.floor(Math.random() * 5)] + rnd(-6, 6), 100, 62]; // accent
};
function launch(x, targetY) {
  const ty = targetY ?? rnd(H * .12, H * .5), sx = x ?? rnd(W * .1, W * .9);
  const g = .13 * (H / 800 + .4), vy = -Math.sqrt(2 * g * (H - ty));
  rockets.push({ x: sx, y: H, vx: rnd(-.6, .6), vy, g, col: palette() });
}
function explode(x, y, col) {
  const type = ['sphere', 'sphere', 'ring', 'willow', 'burst'][Math.floor(Math.random() * 5)];
  const n = Math.round((W < 700 ? 110 : 210) * (calm ? .5 : 1) * rnd(.8, 1.3));
  const k = Math.min(W, H) / 700 + .45;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + rnd(-.03, .03);
    let sp = type === 'ring' ? 5.2 + rnd(-.2, .2) : type === 'burst' ? rnd(1, 7.5) : rnd(1.2, 6.2);
    sp *= k;
    parts.push({
      x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      a: 1, d: type === 'willow' ? rnd(.004, .009) : rnd(.007, .018),
      h: col[0] + rnd(-6, 6), s: col[1], l: col[2], f: type === 'willow' ? .972 : .982,
      g: type === 'willow' ? .05 : .045, tw: Math.random() < .35, w: rnd(1, 2.2)
    });
  }
  flashes.push({ x, y, a: .55, h: col[0] });
  boom();
}
function step(dt) {
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += r.g * dt;
    parts.push({ x: r.x, y: r.y, px: r.x, py: r.y + 4, vx: rnd(-.3, .3), vy: rnd(.2, 1), a: .8, d: .05, h: 38, s: 100, l: 70, f: .96, g: .02, tw: false, w: 1.3 });
    c.fillStyle = '#fff4c8'; c.beginPath(); c.arc(r.x, r.y, 2, 0, 7); c.fill();
    if (r.vy > -.6) { explode(r.x, r.y, r.col); rockets.splice(i, 1); }
  }
  for (const f of flashes) {
    const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 170);
    g.addColorStop(0, `hsla(${f.h},100%,70%,${f.a})`); g.addColorStop(1, 'hsla(30,100%,50%,0)');
    c.fillStyle = g; c.fillRect(f.x - 170, f.y - 170, 340, 340); f.a -= .04 * dt;
  }
  flashes = flashes.filter(f => f.a > 0);
  if (parts.length > 4500) parts.splice(0, parts.length - 4500);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.px = p.x; p.py = p.y; p.vx *= p.f; p.vy = p.vy * p.f + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.a -= p.d * dt;
    if (p.a <= 0) { parts.splice(i, 1); continue; }
    if (p.tw && Math.random() < .25) continue;
    c.strokeStyle = `hsla(${p.h - (1 - p.a) * 14},${p.s}%,${p.l + (1 - p.a) * 10}%,${p.a})`; c.lineWidth = p.w * (.5 + p.a / 2);
    c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x, p.y); c.stroke();
  }
}

/* ---------- background: stars, embers, confetti ---------- */
const confCols = ['#ffd45a', '#ff9420', '#fff3d6', '#ffb347', '#e63946'];
function confettiBurst(n) {
  for (let i = 0; i < n; i++) confetti.push({ x: Math.random() * W, y: rnd(-60, -5), w: rnd(5, 10), h: rnd(3, 6), rot: rnd(0, 6), vr: rnd(-.1, .1), vy: rnd(.8, 2.2), vx: rnd(-.5, .5), ph: rnd(0, 6), col: confCols[Math.floor(Math.random() * 5)] });
}
function back(t, dt) {
  b.clearRect(0, 0, W, H); b.globalCompositeOperation = 'lighter';
  for (const s of stars) { b.globalAlpha = .35 + .65 * Math.abs(Math.sin(t / 1000 * s.s + s.p)); b.fillStyle = '#fff6dc'; b.beginPath(); b.arc(s.x, s.y, s.r, 0, 7); b.fill(); }
  b.shadowColor = '#ffb02e'; b.shadowBlur = 10;
  for (const e of embers) {
    e.y -= e.vy * dt; e.x += Math.sin(t / 1500 + e.p) * .25; if (e.y < -6) { e.y = H + 6; e.x = Math.random() * W; }
    b.globalAlpha = .25 + .55 * Math.abs(Math.sin(t / 700 + e.p)); b.fillStyle = '#ffc247'; b.beginPath(); b.arc(e.x, e.y, e.r, 0, 7); b.fill();
  }
  b.shadowBlur = 0; b.globalCompositeOperation = 'source-over'; b.globalAlpha = .9;
  for (let i = confetti.length - 1; i >= 0; i--) {
    const q = confetti[i]; q.y += q.vy * dt; q.x += (q.vx + Math.sin(t / 600 + q.ph) * .6) * dt; q.rot += q.vr * dt;
    if (q.y > H + 20) { confetti.splice(i, 1); continue; }
    b.save(); b.translate(q.x, q.y); b.rotate(q.rot); b.scale(1, Math.abs(Math.cos(t / 400 + q.ph)) + .15);
    b.fillStyle = q.col; b.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); b.restore();
  }
  b.globalAlpha = 1;
}

/* ---------- main loop ---------- */
let last = performance.now(), nextLaunch = 900, nextConf = 0;
function frame(now) {
  const dt = Math.min(2.5, (now - last) / 16.67); last = now;
  nextLaunch -= dt * 16.67; nextConf -= dt * 16.67;
  if (nextLaunch <= 0) {
    const salvo = Math.random() < .25 ? 3 : 1;
    for (let i = 0; i < salvo; i++) setTimeout(() => launch(), i * 220);
    nextLaunch = rnd(500, 1300);
  }
  if (nextConf <= 0 && confetti.length < 70) { confettiBurst(2); nextConf = 350; }
  back(now, dt); step(dt); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setTimeout(() => confettiBurst(60), 3200);
addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  launch(e.clientX, Math.min(e.clientY, H * .6)); startMusic();
});

/* ---------- countdown to 1 Jan 2027 ---------- */
const target = new Date(2027, 0, 1, 0, 0, 0);
function tick() {
  const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
  if (s === 0) { $('cd').classList.add('done'); $('cd').textContent = 'It’s 2027. Happy New Year!'; return; }
  const p = n => String(n).padStart(2, '0');
  $('cd-d').textContent = Math.floor(s / 86400); $('cd-h').textContent = p(Math.floor(s % 86400 / 3600));
  $('cd-m').textContent = p(Math.floor(s % 3600 / 60)); $('cd-s').textContent = p(s % 60);
}
tick(); setInterval(tick, 1000);

/* ---------- sound: generated music + soft booms ---------- */
let ac, master, playing = false, userMuted = false, seq, n = 0;
const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
function tone(f, t, d, v, type) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .05);
}
function beat() {
  const ch = chords[Math.floor(n / 8) % 4], t = ac.currentTime + .05;
  if (n % 8 === 0) { tone(ch[0] / 2, t, 2.6, .16, 'sine'); ch.forEach(f => tone(f, t, 2.8, .04, 'sine')); }
  tone(ch[[0, 1, 2, 1, 2, 1, 2, 1][n % 8]] * 2, t, 1.1, .09, 'triangle'); n++;
}
function boom() {
  if (!playing) return;
  const len = ac.sampleRate * .5, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 500; g.gain.value = .22; s.buffer = buf; s.connect(lp); lp.connect(g); g.connect(master); s.start();
}
function setMusic(on) {
  const btn = $('snd'); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Music on' : 'Music off';
  if (on) { ac = ac || new AudioContext(); ac.resume(); master = master || Object.assign(ac.createGain(), {}); master.connect(ac.destination); master.gain.value = .8; if (!playing) { beat(); seq = setInterval(beat, 380); } playing = true; }
  else if (playing) { clearInterval(seq); master.disconnect(); playing = false; }
}
function startMusic() { if (!playing && !userMuted && !startMusic.done) { startMusic.done = true; try { setMusic(true); } catch (e) {} } }
$('snd').onclick = () => { startMusic.done = true; userMuted = playing; try { setMusic(!playing); } catch (e) {} };
