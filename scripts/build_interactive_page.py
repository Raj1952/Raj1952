#!/usr/bin/env python3
"""Build self-contained interactive Magnetic ASCII Particle Lab (docs/index.html)."""
from __future__ import annotations

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRID_PATH = ROOT / "data" / "ascii_color_grid.json"
PORTRAIT_PATH = ROOT / "data" / "portrait_cutout.png"
OUT = ROOT / "docs" / "index.html"

TEMPLATE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Rajvardhan Jagtap — Interactive ASCII Particle Portrait</title>
<style>
  :root {
    --void: #050507;
    --surface: #0b0c10;
    --hairline: #1f232e;
    --hairline-hi: #2e3444;
    --ivory: #f8f7f4;
    --ash: #a1a7b5;
    --muted: #687082;
    --saffron: #f5a623;
    --marigold: #fcc729;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; overflow: hidden;
    background: var(--void); color: var(--ivory);
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif;
    user-select: none; -webkit-user-select: none;
  }
  canvas { display: block; width: 100vw; height: 100vh; cursor: none; touch-action: none; }

  .chrome-top {
    position: fixed; top: 20px; left: 24px; right: 24px;
    display: flex; align-items: center; justify-content: space-between;
    pointer-events: none; z-index: 10;
    font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace;
    font-size: 11px; letter-spacing: 0.14em; color: var(--ash);
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .dot {
    width: 7px; height: 7px; border-radius: 99px; background: var(--marigold);
    box-shadow: 0 0 12px var(--marigold);
    animation: pulse 2s ease-in-out infinite;
  }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }

  .title-overlay {
    position: fixed; left: 28px; bottom: 88px; pointer-events: none; z-index: 10;
  }
  .title-overlay h1 {
    font-size: clamp(22px, 3.2vw, 38px); font-weight: 800; letter-spacing: -0.04em; line-height: 0.96;
  }
  .title-overlay h1 span { color: var(--marigold); }
  .title-overlay p {
    margin-top: 8px;
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 11px; letter-spacing: 0.08em; color: var(--muted);
  }

  .dock {
    position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%);
    display: flex; align-items: center; gap: 6px; padding: 6px;
    background: rgba(11, 12, 16, 0.84);
    border: 1px solid var(--hairline-hi);
    border-radius: 999px;
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    z-index: 20;
    max-width: calc(100vw - 24px);
    overflow-x: auto;
  }
  .dock button, .dock a {
    appearance: none; border: 1px solid transparent; background: transparent;
    color: var(--ash); text-decoration: none;
    font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
    font-size: 11px; font-weight: 600; letter-spacing: 0.08em;
    padding: 8px 13px; border-radius: 999px; cursor: pointer;
    transition: background 180ms ease, color 180ms ease, border-color 180ms ease;
    white-space: nowrap;
  }
  .dock button:hover, .dock a:hover { color: var(--ivory); background: rgba(255,255,255,0.06); }
  .dock button.active {
    background: rgba(245, 166, 35, 0.16);
    color: var(--marigold);
    border-color: rgba(252, 199, 41, 0.45);
  }
  .sep { width: 1px; height: 18px; background: var(--hairline-hi); margin: 0 2px; flex-shrink: 0; }
  .stats { color: var(--muted); }
  .stats strong { color: var(--ivory); }

  @media (max-width: 680px) {
    .title-overlay { display: none; }
    .chrome-top .stats { display: none; }
  }
</style>
</head>
<body>
<canvas id="stage"></canvas>

<div class="chrome-top">
  <div class="brand"><span class="dot"></span><span>RAJVARDHAN JAGTAP // MAGNETIC ASCII LAB</span></div>
  <div class="stats"><strong id="pcount">0</strong> GLYPHS &nbsp;·&nbsp; <strong id="fps">60</strong> FPS</div>
</div>

<div class="title-overlay">
  <h1>MOVE. <span>PULL.</span><br>SHATTER.</h1>
  <p>Hover to bend the field · Click for shockwave</p>
</div>

<div class="dock" role="toolbar" aria-label="Particle controls">
  <button data-mode="repel" class="active">REPEL</button>
  <button data-mode="attract">ATTRACT</button>
  <button data-mode="swirl">SWIRL</button>
  <span class="sep"></span>
  <button id="btnView" title="Cycle ASCII / Hybrid / Photo">VIEW: ASCII</button>
  <button id="btnReplay">REPLAY GATHER</button>
  <span class="sep"></span>
  <a href="https://github.com/Raj1952">GITHUB ↗</a>
</div>

<script>
const GRID = __GRID_JSON__;
const PHOTO_SRC = "data:image/png;base64,__PHOTO_B64__";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const pCountEl = document.getElementById("pcount");
const fpsEl = document.getElementById("fps");

const photo = new Image();
photo.src = PHOTO_SRC;

let W = 0, H = 0, dpr = 1;
let particles = [];
let shockwaves = [];
let mode = "repel"; // repel | attract | swirl
let viewMode = 0;   // 0=ASCII, 1=Hybrid, 2=Photo
const viewLabels = ["ASCII", "HYBRID", "PHOTO"];

const pointer = { x: -9999, y: -9999, active: false, down: false };
let frameCount = 0, lastFpsTime = performance.now();
let portraitRect = { x: 0, y: 0, w: 0, h: 0 };
let startTime = performance.now();

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layoutParticles(false);
}

function layoutParticles(explode) {
  const maxH = H * 0.78;
  const maxW = W * 0.84;
  const aspect = GRID.cols / GRID.rows * 0.78;
  let ph = maxH;
  let pw = ph * aspect;
  if (pw > maxW) { pw = maxW; ph = pw / aspect; }
  const ox = (W - pw) * 0.5;
  const oy = (H - ph) * 0.46;
  portraitRect = { x: ox, y: oy, w: pw, h: ph };

  const cw = pw / GRID.cols;
  const ch = ph / GRID.rows;
  const fontSize = Math.max(6.5, Math.min(13, cw * 1.38));

  const newList = [];
  let idx = 0;
  for (const row of GRID.cells) {
    for (const [gx, glyph, color] of row.items) {
      const tx = ox + (gx + 0.5) * cw;
      const ty = oy + (row.y + 0.5) * ch;
      let p = particles[idx];
      if (!p || explode) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.max(W, H) * (0.42 + Math.random() * 0.45);
        p = {
          x: W * 0.5 + Math.cos(ang) * rad,
          y: H * 0.48 + Math.sin(ang) * rad,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          tx, ty, glyph, color, fontSize,
          spring: 0.068 + Math.random() * 0.042,
          damp: 0.78 + Math.random() * 0.06,
          delay: (gx / GRID.cols) * 110 + Math.random() * 160,
          flash: 0,
        };
      } else {
        p.tx = tx; p.ty = ty; p.fontSize = fontSize;
      }
      newList.push(p);
      idx++;
    }
  }
  particles = newList;
  pCountEl.textContent = particles.length.toLocaleString();
  if (explode) startTime = performance.now();
}

function triggerShockwave(sx, sy) {
  shockwaves.push({ x: sx, y: sy, r: 6, maxR: Math.max(W, H) * 0.55, alpha: 0.9 });
  for (const p of particles) {
    const dx = p.x - sx, dy = p.y - sy;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 280) {
      const f = (1 - dist / 280) * 18;
      p.vx += (dx / dist) * f;
      p.vy += (dy / dist) * f;
      p.flash = Math.min(1, p.flash + (1 - dist / 280) * 0.95);
    }
  }
}

function drawBackdrop(now) {
  // Pure void carbon + subtle marigold radial spotlight behind portrait
  ctx.fillStyle = "#050507";
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5, cy = H * 0.46;
  const r = Math.min(W, H) * 0.44;
  const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  grad.addColorStop(0, "rgba(252, 199, 41, 0.14)");
  grad.addColorStop(0.55, "rgba(245, 166, 35, 0.05)");
  grad.addColorStop(1, "rgba(5, 5, 7, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Rotating hairline lens aperture ring
  const ringR = Math.min(W, H) * 0.34;
  const t = now * 0.00018;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t);
  ctx.strokeStyle = "rgba(46, 52, 68, 0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 6 === 0;
    const r1 = ringR - (major ? 7 : 3), r2 = ringR + (major ? 7 : 3);
    ctx.strokeStyle = major ? "rgba(252, 199, 41, 0.45)" : "rgba(161, 167, 181, 0.16)";
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.stroke();
  }
  ctx.restore();

  // Counter-rotating inner dashed reticle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-t * 1.6);
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = "rgba(245, 166, 35, 0.25)";
  ctx.beginPath(); ctx.arc(0, 0, ringR * 0.80, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Optional photo blend layer (Hybrid / Photo mode)
  if (viewMode > 0 && photo.complete) {
    ctx.save();
    ctx.globalAlpha = viewMode === 2 ? 0.96 : 0.34;
    const pr = portraitRect;
    const scale = Math.min(pr.w / photo.width, pr.h / photo.height) * 1.05;
    const dw = photo.width * scale, dh = photo.height * scale;
    ctx.drawImage(photo, pr.x + (pr.w - dw) * 0.5, pr.y + pr.h - dh, dw, dh);
    ctx.restore();
  }
}

function tick(now) {
  drawBackdrop(now);

  // Expanding shockwave rings
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.r += 11;
    s.alpha *= 0.93;
    ctx.strokeStyle = `rgba(252, 199, 41, ${s.alpha.toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    if (s.alpha < 0.02 || s.r > s.maxR) shockwaves.splice(i, 1);
  }

  const elapsed = now - startTime;
  const radius = Math.min(W, H) * 0.20;
  const radiusSq = radius * radius;
  const asciiAlpha = viewMode === 2 ? 0.14 : (viewMode === 1 ? 0.82 : 1.0);

  if (particles.length) {
    ctx.font = `700 ${particles[0].fontSize.toFixed(1)}px ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }

  for (const p of particles) {
    if (elapsed > p.delay) {
      // Spring home toward exact portrait target
      p.vx += (p.tx - p.x) * p.spring;
      p.vy += (p.ty - p.y) * p.spring;
    } else {
      // Gentle swirling wait before locking into formation
      const dx = p.x - W * 0.5, dy = p.y - H * 0.46;
      p.vx += -dy * 0.00018;
      p.vy += dx * 0.00018;
    }

    // Hover magnetic force field
    if (pointer.active) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < radiusSq && d2 > 0.1) {
        const d = Math.sqrt(d2);
        const strength = (1 - d / radius);
        const nx = dx / d, ny = dy / d;
        if (mode === "repel") {
          const f = strength * strength * 7.8;
          p.vx += nx * f; p.vy += ny * f;
          p.flash = Math.max(p.flash, strength * 0.7);
        } else if (mode === "attract") {
          const f = strength * 2.2;
          p.vx -= nx * f; p.vy -= ny * f;
          p.flash = Math.max(p.flash, strength * 0.55);
        } else {
          // Swirl tangential vortex + light inward pull
          const f = strength * 3.8;
          p.vx += (-ny * f) - (nx * strength * 0.6);
          p.vy += (nx * f) - (ny * strength * 0.6);
          p.flash = Math.max(p.flash, strength * 0.65);
        }
      }
    }

    p.vx *= p.damp;
    p.vy *= p.damp;
    p.x += p.vx;
    p.y += p.vy;
    p.flash *= 0.90;

    ctx.globalAlpha = Math.min(1, asciiAlpha + p.flash * 0.35);
    ctx.fillStyle = p.flash > 0.25 ? "#fcc729" : p.color;
    ctx.fillText(p.glyph, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  // Custom marigold magnetic cursor reticle
  if (pointer.active) {
    ctx.save();
    ctx.strokeStyle = mode === "attract" ? "rgba(52,211,153,0.65)" : "rgba(252,199,41,0.72)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([3, 7]);
    ctx.globalAlpha = 0.26;
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // FPS telemetry
  frameCount++;
  if (now - lastFpsTime > 500) {
    fpsEl.textContent = Math.round((frameCount * 1000) / (now - lastFpsTime));
    frameCount = 0;
    lastFpsTime = now;
  }

  requestAnimationFrame(tick);
}

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; });
window.addEventListener("pointerleave", () => { pointer.active = false; });
canvas.addEventListener("pointerdown", (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
  triggerShockwave(e.clientX, e.clientY);
});

document.querySelectorAll(".dock button[data-mode]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    mode = btn.dataset.mode;
    document.querySelectorAll(".dock button[data-mode]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

document.getElementById("btnView").addEventListener("click", (e) => {
  e.stopPropagation();
  viewMode = (viewMode + 1) % 3;
  e.currentTarget.textContent = `VIEW: ${viewLabels[viewMode]}`;
});

document.getElementById("btnReplay").addEventListener("click", (e) => {
  e.stopPropagation();
  layoutParticles(true);
});

resize();
layoutParticles(true);
if (location.hash === "#settled") {
  startTime = performance.now() - 8000;
  for (const p of particles) { p.x = p.tx; p.y = p.ty; p.vx = 0; p.vy = 0; }
}
requestAnimationFrame(tick);
</script>
</body>
</html>
"""

def main() -> int:
    grid = json.loads(GRID_PATH.read_text(encoding="utf-8"))["web"]
    photo_b64 = base64.b64encode(PORTRAIT_PATH.read_bytes()).decode("ascii")
    html_out = TEMPLATE.replace("__GRID_JSON__", json.dumps(grid, separators=(",", ":")))
    html_out = html_out.replace("__PHOTO_B64__", photo_b64)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html_out, encoding="utf-8")
    print(f"Built {OUT}: {OUT.stat().st_size:,} bytes")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
