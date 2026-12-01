// Star Catcher: Neon Rain — a tiny browser game built from one prompt.
// Move the glowing basket, catch falling stars, dodge red meteors.
// 3 lives, 45 seconds, score, game over, restart. No dependencies.
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  basket.y = H - 92;
  basket.x = Math.max(70, Math.min(W - 70, basket.x || W / 2));
}
window.addEventListener("resize", resize);

// ---- state ----
const GAME_LEN = 45;
let state = "menu"; // menu | playing | over
let score = 0, lives = 3, combo = 0, bestCombo = 0;
let timeLeft = GAME_LEN, elapsed = 0, lastTs = 0;
let spawnTimer = 0, shake = 0, flash = 0;
let items = [];      // falling stars / meteors
let particles = [];  // catch bursts
let bgStars = [];    // twinkling backdrop
let highScore = 0;
try { highScore = Number(localStorage.getItem("neon-rain-best") || 0) || 0; } catch (e) {}

const basket = { x: 0, y: 0, w: 150, h: 26, target: 0, speed: 0 };

// backdrop stars
for (let i = 0; i < 90; i++) {
  bgStars.push({
    x: Math.random(), y: Math.random() * 0.7,
    r: 0.6 + Math.random() * 1.8,
    p: Math.random() * Math.PI * 2,
    s: 0.5 + Math.random() * 1.5,
  });
}

function reset() {
  score = 0; lives = 3; combo = 0; bestCombo = 0;
  timeLeft = GAME_LEN; elapsed = 0;
  items = []; particles = [];
  spawnTimer = 0; shake = 0; flash = 0;
  basket.x = W / 2; basket.target = W / 2;
}

function startGame() {
  reset();
  state = "playing";
  blip(660, 0.07);
}

function endGame() {
  state = "over";
  if (score > highScore) {
    highScore = score;
    try { localStorage.setItem("neon-rain-best", String(highScore)); } catch (e) {}
  }
  blip(180, 0.25);
}

// ---- tiny sound, WebAudio only, fails silently ----
let audioCtx = null;
function blip(freq, dur) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

// ---- spawning ----
function spawnItem() {
  const r = Math.random();
  const kind = r < 0.14 ? "gold" : r < 0.42 ? "meteor" : "star";
  items.push({
    kind,
    x: 30 + Math.random() * (W - 60),
    y: -30,
    vy: (kind === "meteor" ? 340 : 210) + Math.random() * 130 + elapsed * 3,
    vx: (Math.random() - 0.5) * 60,
    r: kind === "gold" ? 15 : kind === "meteor" ? 17 : 13,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 4,
  });
}

// ---- input ----
function moveTo(clientX) {
  basket.target = Math.max(basket.w / 2 + 8, Math.min(W - basket.w / 2 - 8, clientX));
}
canvas.addEventListener("pointermove", (e) => moveTo(e.clientX));
canvas.addEventListener("pointerdown", (e) => {
  moveTo(e.clientX);
  if (state !== "playing") startGame();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") basket.target -= 46;
  if (e.key === "ArrowRight" || e.key === "d") basket.target += 46;
  if (e.key === "r" || e.key === "R") { if (state !== "menu") startGame(); }
  if ((e.key === " " || e.key === "Enter") && state !== "playing") startGame();
  basket.target = Math.max(basket.w / 2 + 8, Math.min(W - basket.w / 2 - 8, basket.target));
});

// ---- drawing helpers ----
function drawStar(x, y, r, rot, color, glow) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = glow; ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? "moveTo" : "lineTo"](Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawMeteor(x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = "#ff2d55"; ctx.shadowBlur = 22;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.6);
  g.addColorStop(0, "#fff3e0"); g.addColorStop(0.45, "#ff7a3d"); g.addColorStop(1, "#ff2d55");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,122,61,.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
  ctx.restore();
}

function drawBasket() {
  const x = basket.x, y = basket.y, w = basket.w, h = basket.h;
  ctx.save();
  ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 26;
  const g = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
  g.addColorStop(0, "#0ea5e9"); g.addColorStop(0.5, "#67e8f9"); g.addColorStop(1, "#0ea5e9");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2 + 14, y + h);
  ctx.quadraticCurveTo(x, y + h + 10, x + w / 2 - 14, y + h);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillRect(x - w / 2 - 4, y - 5, w + 8, 6);
  ctx.restore();
}

function drawSkyline() {
  ctx.save();
  ctx.fillStyle = "#120a24";
  let x = -20;
  while (x < W + 40) {
    const bw = 40 + ((x * 37) % 70 + 70) % 70;
    const bh = 40 + ((x * 53) % 110 + 110) % 110;
    ctx.fillRect(x, H - bh, bw, bh);
    ctx.fillStyle = "rgba(255,214,120,.5)";
    for (let wy = H - bh + 12; wy < H - 12; wy += 22) {
      for (let wx = x + 8; wx < x + bw - 8; wx += 18) {
        if (((wx * 7 + wy * 13) % 5) < 2) ctx.fillRect(wx, wy, 5, 7);
      }
    }
    ctx.fillStyle = "#120a24";
    x += bw + 12;
  }
  ctx.restore();
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.55, color });
  }
}

// ---- update ----
function update(dt) {
  if (state === "playing") {
    elapsed += dt;
    timeLeft = Math.max(0, GAME_LEN - elapsed);
    spawnTimer -= dt;
    const interval = Math.max(0.34, 0.85 - elapsed * 0.011);
    if (spawnTimer <= 0) { spawnItem(); spawnTimer = interval; }
    if (timeLeft <= 0) { endGame(); }
  }

  // basket easing toward target
  basket.x += (basket.target - basket.x) * Math.min(1, dt * 14);

  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy * dt;
    it.x += it.vx * dt + Math.sin((it.y + it.rot * 40) * 0.02) * 0.6;
    it.rot += it.spin * dt;
    if (it.y > H + 40) {
      if (it.kind !== "meteor" && state === "playing") {
        combo = 0; // a star that hits the ground breaks the combo
      }
      items.splice(i, 1);
      continue;
    }
    // catch?
    if (state === "playing" &&
        it.y + it.r >= basket.y - 4 && it.y - it.r <= basket.y + basket.h + 8 &&
        Math.abs(it.x - basket.x) <= basket.w / 2 + it.r * 0.5) {
      if (it.kind === "meteor") {
        lives -= 1; combo = 0; shake = 14; flash = 0.35;
        burst(it.x, it.y, "#ff2d55", 22);
        blip(140, 0.2);
        if (lives <= 0) endGame();
      } else {
        combo += 1;
        bestCombo = Math.max(bestCombo, combo);
        const base = it.kind === "gold" ? 30 : 10;
        const gained = base + Math.min(combo - 1, 9) * 2;
        score += gained;
        burst(it.x, basket.y, it.kind === "gold" ? "#ffd94d" : "#7cf2ff", it.kind === "gold" ? 26 : 14);
        blip(it.kind === "gold" ? 990 : 620 + Math.min(combo, 12) * 24, 0.09);
      }
      items.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  if (shake > 0) shake = Math.max(0, shake - dt * 40);
  if (flash > 0) flash = Math.max(0, flash - dt * 1.4);
}

// ---- render ----
function render(t) {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0b0716"); sky.addColorStop(0.55, "#1b0f3a"); sky.addColorStop(1, "#3b115f");
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);

  // moon (kept clear of the HUD in the top corners)
  ctx.save();
  ctx.shadowColor = "#ffe9a8"; ctx.shadowBlur = 40;
  ctx.fillStyle = "#ffedb0";
  ctx.beginPath(); ctx.arc(110, 300, 40, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // twinkling backdrop stars
  for (const s of bgStars) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.001 * s.s + s.p));
    ctx.globalAlpha = a;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawSkyline();

  for (const it of items) {
    if (it.kind === "meteor") drawMeteor(it.x, it.y, it.r, it.rot);
    else drawStar(it.x, it.y, it.r, it.rot, it.kind === "gold" ? "#ffd94d" : "#8ef6ff", it.kind === "gold" ? "#ffb800" : "#22d3ee");
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.55);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawBasket();

  // HUD
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,255,255,.95)";
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SCORE " + score, 22, 52);
  ctx.textAlign = "right";
  ctx.fillText(Math.ceil(timeLeft) + "s", W - 22, 52);
  ctx.textAlign = "center";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillStyle = combo >= 3 ? "#ffd94d" : "rgba(255,255,255,.75)";
  if (combo >= 2) ctx.fillText("COMBO x" + combo, W / 2, 52);
  // lives as hearts
  ctx.font = "28px system-ui, sans-serif";
  ctx.textAlign = "left";
  let hearts = "";
  for (let i = 0; i < 3; i++) hearts += i < lives ? "♥ " : "♡ ";
  ctx.fillStyle = "#ff5d8f";
  ctx.fillText(hearts, 22, 96);
  ctx.fillStyle = "rgba(255,255,255,.6)";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("BEST " + highScore, W - 22, 96);

  if (state === "menu") {
    ctx.fillStyle = "rgba(8,4,20,.55)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#8ef6ff";
    ctx.font = "800 64px system-ui, sans-serif";
    ctx.fillText("STAR CATCHER", W / 2, H * 0.34);
    ctx.fillStyle = "#ffd94d";
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.fillText("NEON RAIN", W / 2, H * 0.34 + 58);
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "400 26px system-ui, sans-serif";
    ctx.fillText("Catch the falling stars. Dodge the red meteors.", W / 2, H * 0.34 + 122);
    ctx.fillText("45 seconds. 3 lives. Golden stars are worth 30.", W / 2, H * 0.34 + 158);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 30px system-ui, sans-serif";
    const pulse = 0.6 + 0.4 * Math.sin(t * 0.005);
    ctx.globalAlpha = pulse;
    ctx.fillText("▶  TAP OR PRESS SPACE TO PLAY", W / 2, H * 0.62);
    ctx.globalAlpha = 1;
  }

  if (state === "over") {
    ctx.fillStyle = "rgba(8,4,20,.62)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5d8f";
    ctx.font = "800 64px system-ui, sans-serif";
    ctx.fillText("GAME OVER", W / 2, H * 0.36);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.fillText("SCORE  " + score, W / 2, H * 0.36 + 70);
    ctx.fillStyle = "#ffd94d";
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText("Best combo x" + bestCombo + "   •   Best score " + highScore, W / 2, H * 0.36 + 116);
    ctx.fillStyle = "#8ef6ff";
    ctx.font = "700 28px system-ui, sans-serif";
    ctx.fillText("Tap or press R to play again", W / 2, H * 0.60);
  }

  if (flash > 0) {
    ctx.fillStyle = "rgba(255,45,85," + (flash * 0.35) + ")";
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  ctx.restore();
}

// ---- loop ----
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  update(dt);
  render(ts);
  requestAnimationFrame(frame);
}

resize();
reset();
requestAnimationFrame(frame);
