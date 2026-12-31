import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outPath = path.join(rootDir, "docs/index.html");
const config = JSON.parse(await fs.readFile(path.join(__dirname, "config.json"), "utf8"));

let ghData;
try {
  ghData = JSON.parse(await fs.readFile(path.join(__dirname, "data/github.json"), "utf8"));
} catch {
  ghData = {
    source: "fallback",
    updatedAt: new Date().toISOString().slice(0, 10),
    stats: { commits: 125, prs: 3, issues: 0, stars: 6, repos: 21, followers: 1 },
    calendar: { total: 147, days: [], currentStreak: { length: 2, start: "", end: "" }, longestStreak: { length: 6, start: "", end: "" } },
    languages: [
      { name: "TypeScript", size: 46 },
      { name: "Python", size: 21 },
      { name: "CSS", size: 12 },
      { name: "Jupyter Notebook", size: 11 },
      { name: "JavaScript", size: 10 },
    ],
  };
}

const LINKEDIN_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";

function getIcon(slug) {
  if (slug === "linkedin") return LINKEDIN_PATH;
  const k = "si" + slug[0].toUpperCase() + slug.slice(1);
  return simpleIcons[k]?.path || "";
}

// Build tight 48x44 hybrid ASCII portrait grid straight from profile/avatar.jpg
const avatarPath = path.join(__dirname, "avatar.jpg");
const meta = await sharp(avatarPath).metadata();
const cropW = Math.round(meta.width * 0.36);
const cropH = Math.round(meta.height * 0.46);
const left = Math.round(meta.width * 0.30);
const top = Math.round(meta.height * 0.04);
const COLS = 46, ROWS = 42;
const { data } = await sharp(avatarPath)
  .extract({ left, top, width: cropW, height: cropH })
  .sharpen({ sigma: 1.4, m1: 1.2, m2: 0.6 })
  .linear(1.2, -14)
  .resize(COLS, ROWS, { fit: "cover", position: "top", kernel: "lanczos3" })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const RAMP = ".:-=+*#@";
const portraitCells = [];
for (let y = 0; y < ROWS; y++) {
  for (let x = 0; x < COLS; x++) {
    const i = (y * COLS + x) * 3;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (Math.max(r, g, b) <= 8) continue;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const lvl = Math.min(7, Math.max(0, Math.floor(Math.pow(lum / 255, 0.88) * 8)));
    portraitCells.push([x, y, lvl, RAMP[lvl]]);
  }
}

const photoB64 = (
  await sharp(avatarPath)
    .extract({ left, top, width: cropW, height: cropH })
    .resize(320, 320, { fit: "cover", position: "top" })
    .jpeg({ quality: 86 })
    .toBuffer()
).toString("base64");

const payload = {
  config: {
    ...config,
    about: config.about.map((a) => ({
      ...a,
      hash: crypto.createHash("sha1").update(a.message + a.date).digest("hex").slice(0, 7),
    })),
    stack: config.stack.map((s) => ({ ...s, path: getIcon(s.slug) })),
    links: config.links.map((l) => ({ ...l, path: getIcon(l.slug) })),
  },
  gh: ghData,
  portrait: { cols: COLS, rows: ROWS, cells: portraitCells },
  allProjects: [
    ...config.projects,
    { name: "CareCircle-Android", url: "https://github.com/Raj1952/CareCircle-Android", description: "Native Android companion crafted with Jetpack Compose & Material 3.", language: "Kotlin", tags: ["Compose", "Material 3", "Health"] },
    { name: "WorldCup26", url: "https://github.com/Raj1952/WorldCup26", description: "Calibrated World Cup 2026 match forecasting — XGBoost, RPS & Streamlit.", language: "Python", tags: ["XGBoost", "RPS", "Streamlit"] },
    { name: "XCropStress", url: "https://github.com/Raj1952/XCropStress", description: "Random Forest + SHAP Explainable AI for multi-class crop stress detection.", language: "Python", tags: ["XAI", "SHAP", "ML"] },
    { name: "rag-fastapi-ollama", url: "https://github.com/Raj1952/rag-fastapi-ollama", description: "Multi-user RAG system with ChromaDB metadata filtering for personal AI.", language: "Python", tags: ["RAG", "FastAPI", "ChromaDB"] },
  ],
};

const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Rajvardhan Jagtap — Interactive Engineering Dashboard</title>
<style>
  :root[data-theme="dark"] {
    --bg:#06090f; --card:#0b101b; --tile:#101726; --border:#1b263d; --border-hi:#2c3f63;
    --grid:#162238; --text:#f1f5f9; --muted:#8ba0bd; --accent:#3b9eff; --bright:#7dd3fc;
    --empty:#121c30; --l1:#15365b; --l2:#1c62b5; --l3:#3b9eff; --l4:#7dd3fc;
    --p0:#13223a;--p1:#1c3558;--p2:#224b7d;--p3:#2865ac;--p4:#3885db;--p5:#60aefa;--p6:#9ad0ff;--p7:#e6f4ff;
  }
  :root[data-theme="light"] {
    --bg:#eef3fa; --card:#f8fbff; --tile:#edf3fb; --border:#d4e0f0; --border-hi:#adc4e4;
    --grid:#dbe6f5; --text:#0a1526; --muted:#516582; --accent:#1d4ed8; --bright:#0284c7;
    --empty:#e4ecf7; --l1:#b8d7fe; --l2:#60a5fa; --l3:#2563eb; --l4:#1e3a8a;
    --p0:#081120;--p1:#112544;--p2:#183b6e;--p3:#1f58a6;--p4:#2e7dd6;--p5:#58a6f8;--p6:#9ccbff;--p7:#e0f0ff;
  }
  * { box-sizing:border-box; margin:0; padding:0; }
  body {
    background:var(--bg); color:var(--text); min-height:100vh;
    font-family: ui-monospace,'SFMono-Regular','Cascadia Code','JetBrains Mono',Menlo,Consolas,monospace;
    padding:20px 16px 64px; transition:background 220ms ease,color 220ms ease;
  }
  .wrap { max-width:1120px; margin:0 auto; display:flex; flex-direction:column; gap:14px; }
  .topbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding:2px 4px; }
  .brand { font-size:12px; font-weight:700; letter-spacing:.12em; color:var(--bright); display:flex; align-items:center; gap:8px; }
  .dot { width:8px; height:8px; border-radius:99px; background:#34d399; box-shadow:0 0 10px #34d399; }
  .actions { display:flex; gap:8px; flex-wrap:wrap; }
  .btn {
    border:1px solid var(--border-hi); background:var(--card); color:var(--text);
    padding:7px 12px; border-radius:999px; font:inherit; font-size:11px; font-weight:700;
    cursor:pointer; transition:all 160ms ease; text-decoration:none; display:inline-flex; align-items:center; gap:6px;
  }
  .btn:hover, .btn.active { border-color:var(--bright); color:var(--bright); background:var(--tile); }

  .card {
    background:var(--card); border:1px solid var(--border); border-radius:16px; padding:18px 20px;
    position:relative; overflow:hidden; transition:border-color 180ms ease;
  }
  .card:hover { border-color:var(--border-hi); }
  .card-head {
    display:flex; justify-content:space-between; align-items:center; gap:8px;
    padding-bottom:10px; margin-bottom:14px; border-bottom:1px solid var(--border);
    font-size:12px; font-weight:700; letter-spacing:.1em; color:var(--bright);
  }
  .card-head small { color:var(--muted); font-weight:400; letter-spacing:.02em; font-size:11px; }

  .hero { display:grid; grid-template-columns:340px 1fr; gap:24px; align-items:center; }
  .stage-box {
    position:relative; width:100%; aspect-ratio:1/1; background:var(--tile);
    border:1px solid var(--border); border-radius:12px; overflow:hidden;
  }
  .stage-box canvas { display:block; width:100%; height:100%; cursor:crosshair; touch-action:none; }
  .stage-controls { display:flex; gap:6px; flex-wrap:wrap; margin-top:10px; }
  .hero-name {
    font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;
    font-size:clamp(34px,5vw,56px); font-weight:800; letter-spacing:-.04em; line-height:1;
  }
  .hero-name span { color:var(--bright); }
  .hero-role { color:var(--muted); font-size:13.5px; margin-top:10px; line-height:1.5; }
  .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-top:18px; }
  .kpi { background:var(--tile); border:1px solid var(--border); border-radius:10px; padding:12px; }
  .kpi label { display:block; font-size:10px; color:var(--muted); letter-spacing:.08em; }
  .kpi strong { display:block; font-size:24px; margin-top:4px; color:var(--text); }
  .kpi.hi strong { color:var(--bright); }

  .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .grid-3 { display:grid; grid-template-columns:1.1fr 1fr .9fr; gap:14px; }

  .commit {
    display:grid; grid-template-columns:18px 72px 1fr auto; gap:10px; align-items:center;
    padding:9px 10px; border-radius:8px; cursor:pointer; transition:background 150ms ease;
    border:1px solid transparent;
  }
  .commit:hover, .commit.open { background:var(--tile); border-color:var(--border); }
  .commit-dot { width:10px; height:10px; border-radius:3px; background:var(--accent); }
  .commit-hash { color:var(--accent); font-weight:700; font-size:12px; }
  .commit-msg { font-size:12.5px; }
  .commit-date { color:var(--muted); font-size:11px; }
  .commit-detail { grid-column:3 / 5; font-size:11.5px; color:var(--muted); padding-top:4px; display:none; }
  .commit.open .commit-detail { display:block; }

  .stack-grid { display:grid; grid-template-columns:repeat(8,1fr); gap:8px; }
  .tool {
    background:var(--tile); border:1px solid var(--border); border-radius:10px; padding:10px 6px;
    display:flex; flex-direction:column; align-items:center; gap:7px; cursor:pointer;
    transition:transform 150ms ease,border-color 150ms ease;
  }
  .tool:hover { transform:translateY(-2px); border-color:var(--bright); }
  .tool.selected { border-color:var(--bright); box-shadow:0 0 0 1px var(--bright) inset; }
  .tool svg { width:22px; height:22px; }
  .tool span { font-size:10px; text-align:center; }

  .chart-tip {
    position:fixed; pointer-events:none; background:var(--card); border:1px solid var(--bright);
    color:var(--text); font-size:11px; padding:6px 10px; border-radius:8px; z-index:99;
    box-shadow:0 8px 24px rgba(0,0,0,.35); opacity:0; transition:opacity 120ms ease;
    white-space:nowrap;
  }

  .lang-wrap { display:grid; grid-template-columns:190px 1fr; gap:16px; align-items:center; }
  .lang-row { margin-bottom:10px; cursor:pointer; padding:3px 6px; border-radius:6px; transition:background 140ms ease; }
  .lang-row:hover, .lang-row.active { background:var(--tile); }
  .lang-top { display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px; }
  .bar-bg { height:7px; border-radius:99px; background:var(--empty); overflow:hidden; }
  .bar-fill { height:100%; border-radius:99px; transition:width 320ms ease; }

  .hm-scroll { overflow-x:auto; padding-bottom:4px; }
  .hm-grid { display:grid; grid-template-rows:repeat(7,12px); grid-auto-flow:column; gap:3px; width:max-content; }
  .hm-cell { width:12px; height:12px; border-radius:2.5px; cursor:pointer; transition:transform 100ms ease; }
  .hm-cell:hover { transform:scale(1.35); outline:1px solid var(--bright); }
  .hm-cell.streak-hi { outline:1.5px solid var(--text); }

  .proj-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; }
  .proj {
    background:var(--tile); border:1px solid var(--border); border-radius:12px; padding:16px;
    text-decoration:none; color:inherit; display:flex; flex-direction:column; gap:8px;
    transition:transform 160ms ease, border-color 160ms ease; position:relative; overflow:hidden;
  }
  .proj:hover { transform:translateY(-2px); border-color:var(--bright); }
  .proj-title { display:flex; justify-content:space-between; font-size:15px; font-weight:700; }
  .proj-desc { font-size:12px; color:var(--muted); line-height:1.45; }
  .tags { display:flex; gap:6px; flex-wrap:wrap; margin-top:auto; }
  .tag { font-size:10px; padding:3px 8px; border-radius:6px; background:var(--card); border:1px solid var(--border); color:var(--muted); }

  .links-row { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .link-btn {
    background:var(--card); border:1px solid var(--border); border-radius:12px; padding:14px 18px;
    display:flex; align-items:center; justify-content:space-between; color:var(--text);
    text-decoration:none; font-size:13px; font-weight:700; cursor:pointer; font-family:inherit;
    transition:border-color 160ms ease, transform 160ms ease;
  }
  .link-btn:hover { border-color:var(--bright); transform:translateY(-1px); }
  .link-left { display:flex; align-items:center; gap:10px; }
  .link-left svg { width:18px; height:18px; }

  .toast {
    position:fixed; bottom:24px; left:50%; transform:translateX(-50%) translateY(20px);
    background:var(--bright); color:#04111f; padding:8px 16px; border-radius:999px;
    font-size:12px; font-weight:700; opacity:0; pointer-events:none; transition:all 200ms ease; z-index:120;
  }
  .toast.show { opacity:1; transform:translateX(-50%) translateY(0); }

  @media (max-width:900px) {
    .hero,.grid-2,.grid-3,.proj-grid,.links-row { grid-template-columns:1fr; }
    .stack-grid { grid-template-columns:repeat(4,1fr); }
    .kpi-row { grid-template-columns:repeat(2,1fr); }
    .lang-wrap { grid-template-columns:1fr; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="brand"><span class="dot"></span><span>RAJVARDHAN JAGTAP // INTERACTIVE PROFILE</span></div>
    <div class="actions">
      <button class="btn" id="themeBtn">☀ LIGHT MODE</button>
      <a class="btn" href="https://github.com/Raj1952">BACK TO GITHUB ↗</a>
    </div>
  </div>

  <!-- HERO + MAGNETIC ASCII CANVAS -->
  <section class="card">
    <div class="hero">
      <div>
        <div class="stage-box"><canvas id="asciiCanvas"></canvas></div>
        <div class="stage-controls">
          <button class="btn active" data-pmode="repel">Repel</button>
          <button class="btn" data-pmode="attract">Attract</button>
          <button class="btn" data-pmode="swirl">Swirl</button>
          <button class="btn" id="viewBtn">ASCII</button>
          <button class="btn" id="replayBtn">Replay</button>
        </div>
      </div>
      <div>
        <div style="font-size:11px;letter-spacing:.16em;color:var(--bright);margin-bottom:8px;">@Raj1952 · INDIA · INTERACTIVE MODE</div>
        <h1 class="hero-name">RAJVARDHAN<br><span>JAGTAP.</span></h1>
        <p class="hero-role" id="heroRole"></p>
        <div class="kpi-row" id="kpiRow"></div>
      </div>
    </div>
  </section>

  <!-- INTERACTIVE GIT LOG -->
  <section class="card">
    <div class="card-head"><span>$ git log --graph --oneline</span><small>Click any commit to expand details</small></div>
    <div id="commitList"></div>
  </section>

  <!-- INTERACTIVE TECH STACK -->
  <section class="card">
    <div class="card-head"><span>TECH STACK</span><small id="stackHint">Click any tool to filter matching projects</small></div>
    <div class="stack-grid" id="stackGrid"></div>
  </section>

  <!-- BKLIT-STYLE AREA CHART + DONUT RING -->
  <div class="grid-2">
    <section class="card">
      <div class="card-head"><span>ACTIVITY AREA</span><small>Hover curve for exact counts</small></div>
      <svg id="areaSvg" viewBox="0 0 540 230" width="100%"></svg>
    </section>
    <section class="card">
      <div class="card-head"><span>LANGUAGE RING</span><small>Hover slice or bar to inspect</small></div>
      <div class="lang-wrap">
        <svg id="donutSvg" viewBox="0 0 190 190" width="190" height="190"></svg>
        <div id="langList"></div>
      </div>
    </section>
  </div>

  <!-- RADAR + PLATFORM + GAUGE -->
  <div class="grid-3">
    <section class="card">
      <div class="card-head"><span>ENGINEERING RADAR</span><button class="btn" id="radarToggle" style="padding:4px 9px;font-size:10px;">Show Target</button></div>
      <svg id="radarSvg" viewBox="0 0 320 220" width="100%"></svg>
    </section>
    <section class="card">
      <div class="card-head"><span>PLATFORM MIX</span><small>From live repo bytes</small></div>
      <div id="platformBars" style="display:flex;flex-direction:column;gap:16px;padding-top:16px;"></div>
    </section>
    <section class="card">
      <div class="card-head"><span>CADENCE GAUGE</span><button class="btn" id="gaugeBtn" style="padding:4px 9px;font-size:10px;">Cycle Metric</button></div>
      <svg id="gaugeSvg" viewBox="0 0 260 190" width="100%"></svg>
    </section>
  </div>

  <!-- INTERACTIVE STREAK HEATMAP -->
  <section class="card">
    <div class="card-head">
      <span>CONTRIBUTION STREAK</span>
      <button class="btn" id="streakToggle" style="padding:4px 10px;font-size:10px;">Highlight Longest Streak</button>
    </div>
    <div class="hm-scroll"><div class="hm-grid" id="hmGrid"></div></div>
  </section>

  <!-- FILTERABLE PROJECTS -->
  <section class="card">
    <div class="card-head">
      <span>PROJECTS</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;" id="projFilters"></div>
    </div>
    <div class="proj-grid" id="projGrid"></div>
  </section>

  <!-- CONTACT (NO REDUNDANT GITHUB BUTTON) -->
  <div class="links-row" id="linksRow"></div>
</div>

<div class="chart-tip" id="tip"></div>
<div class="toast" id="toast">Copied!</div>

<script>
const DATA = ${JSON.stringify(payload)};
const PHOTO_SRC = "data:image/jpeg;base64,${photoB64}";

const tip = document.getElementById("tip");
const showTip = (html, e) => {
  tip.innerHTML = html;
  tip.style.opacity = "1";
  tip.style.left = Math.min(window.innerWidth - 190, e.clientX + 14) + "px";
  tip.style.top = (e.clientY - 36) + "px";
};
const hideTip = () => { tip.style.opacity = "0"; };
const toastEl = document.getElementById("toast");
const showToast = (msg) => {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 1800);
};

// Theme Toggle
document.getElementById("themeBtn").addEventListener("click", (e) => {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  e.currentTarget.textContent = next === "dark" ? "☀ LIGHT MODE" : "☾ DARK MODE";
  renderAllCharts();
});

// Hero + KPIs
document.getElementById("heroRole").textContent = DATA.config.role + " — hover or click the portrait to bend the magnetic ASCII field.";
const s = DATA.gh.stats;
document.getElementById("kpiRow").innerHTML = [
  ["COMMITS", s.commits, true],
  ["PRS", s.prs, false],
  ["STARS", s.stars, false],
  ["REPOS", s.repos, false],
].map(([l,v,hi]) => \`<div class="kpi \${hi?'hi':''}"><label>\${l}</label><strong>\${v}</strong></div>\`).join("");

// Interactive Git Log
const commitNotes = [
  "Building calm daily check-in flows & family coordination across native SwiftUI and Jetpack Compose.",
  "Iterating on interactive WebGL/Canvas experiences and responsive browser physics.",
  "Trained spatial ML pipeline across 137 Mumbai localities with honest cross-validation and Streamlit UI.",
  "First public commits at Rajarambapu Institute of Technology — grew into AI/ML, mobile, and cloud builds."
];
const commitList = document.getElementById("commitList");
DATA.config.about.forEach((c, i) => {
  const el = document.createElement("div");
  el.className = "commit" + (i === 0 ? " open" : "");
  const hash = c.hash || "4566f9f";
  el.innerHTML = \`<span class="commit-dot"></span><span class="commit-hash">\${hash}</span><span class="commit-msg">\${c.message}\${i===0?' <strong style="color:var(--bright)">(HEAD -&gt; main)</strong>':''}</span><span class="commit-date">\${c.date}</span><div class="commit-detail">\${commitNotes[i]||""}</div>\`;
  el.addEventListener("click", () => el.classList.toggle("open"));
  commitList.appendChild(el);
});

// Magnetic ASCII Portrait Canvas
const ac = document.getElementById("asciiCanvas");
const actx = ac.getContext("2d");
const photoImg = new Image(); photoImg.src = PHOTO_SRC;
let pMode = "repel", pView = 0, pts = [], shocks = [], pStart = performance.now();
const viewNames = ["ASCII", "HYBRID", "PHOTO"];
const ptr = { x: -999, y: -999, active: false };

function initPortrait(scatter) {
  const rect = ac.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  ac.width = Math.max(1, Math.floor(rect.width * dpr));
  ac.height = Math.max(1, Math.floor(rect.height * dpr));
  actx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = rect.width, h = rect.height;
  const cw = (w - 20) / DATA.portrait.cols;
  const ch = (h - 20) / DATA.portrait.rows;
  pts = DATA.portrait.cells.map(([cx, cy, lvl, glyph]) => {
    const tx = 10 + (cx + 0.5) * cw, ty = 10 + (cy + 0.5) * ch;
    const ang = Math.random() * Math.PI * 2;
    const rad = w * (0.55 + Math.random() * 0.45);
    return {
      x: scatter ? w/2 + Math.cos(ang)*rad : tx,
      y: scatter ? h/2 + Math.sin(ang)*rad : ty,
      vx: 0, vy: 0, tx, ty, lvl, glyph, cw, ch,
      spring: 0.06 + Math.random() * 0.04,
      damp: 0.8 + Math.random() * 0.05,
      delay: Math.random() * 220, flash: 0
    };
  });
  if (scatter) pStart = performance.now();
}

function getVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function tickPortrait(now) {
  const w = ac.clientWidth, h = ac.clientHeight;
  actx.fillStyle = getVar("--tile");
  actx.fillRect(0, 0, w, h);
  if (pView > 0 && photoImg.complete) {
    actx.save(); actx.globalAlpha = pView === 2 ? 0.96 : 0.35;
    actx.drawImage(photoImg, 10, 10, w - 20, h - 20);
    actx.restore();
  }
  const el = now - pStart;
  const R = 64, R2 = R * R;
  const pal = [0,1,2,3,4,5,6,7].map(i => getVar("--p"+i));
  actx.font = "700 7.5px ui-monospace, Menlo, monospace";
  actx.textAlign = "center"; actx.textBaseline = "middle";
  const aAlpha = pView === 2 ? 0.12 : (pView === 1 ? 0.85 : 1);

  for (const p of pts) {
    if (el > p.delay) {
      p.vx += (p.tx - p.x) * p.spring;
      p.vy += (p.ty - p.y) * p.spring;
    }
    if (ptr.active) {
      const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx*dx + dy*dy;
      if (d2 < R2 && d2 > 0.1) {
        const d = Math.sqrt(d2), str = 1 - d / R, nx = dx/d, ny = dy/d;
        if (pMode === "repel") { p.vx += nx * str * str * 6; p.vy += ny * str * str * 6; }
        else if (pMode === "attract") { p.vx -= nx * str * 2.2; p.vy -= ny * str * 2.2; }
        else { p.vx += -ny * str * 3.2 - nx * str * 0.4; p.vy += nx * str * 3.2 - ny * str * 0.4; }
        p.flash = Math.max(p.flash, str);
      }
    }
    p.vx *= p.damp; p.vy *= p.damp;
    p.x += p.vx; p.y += p.vy; p.flash *= 0.88;
    actx.globalAlpha = Math.min(1, aAlpha);
    actx.fillStyle = p.flash > 0.25 ? "#7dd3fc" : pal[p.lvl];
    actx.fillRect(p.x - p.cw*0.42, p.y - p.ch*0.42, p.cw*0.84, p.ch*0.84);
    actx.fillStyle = p.lvl >= 6 ? "#091324" : "#e0f2fe";
    actx.fillText(p.glyph, p.x, p.y + 0.5);
  }
  actx.globalAlpha = 1;
  for (let i = shocks.length - 1; i >= 0; i--) {
    const sw = shocks[i]; sw.r += 7; sw.a *= 0.91;
    actx.strokeStyle = \`rgba(125,211,252,\${sw.a.toFixed(2)})\`;
    actx.lineWidth = 1.6; actx.beginPath(); actx.arc(sw.x, sw.y, sw.r, 0, Math.PI*2); actx.stroke();
    if (sw.a < 0.03) shocks.splice(i, 1);
  }
  requestAnimationFrame(tickPortrait);
}
ac.addEventListener("pointermove", (e) => { const r = ac.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.active = true; });
ac.addEventListener("pointerleave", () => ptr.active = false);
ac.addEventListener("pointerdown", (e) => {
  const r = ac.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
  shocks.push({ x: sx, y: sy, r: 4, a: 0.9 });
  pts.forEach(p => { const dx = p.x-sx, dy = p.y-sy, d = Math.hypot(dx,dy)||1; if (d < 120) { const f = (1-d/120)*12; p.vx += dx/d*f; p.vy += dy/d*f; } });
});
document.querySelectorAll("[data-pmode]").forEach(b => b.addEventListener("click", () => {
  pMode = b.dataset.pmode;
  document.querySelectorAll("[data-pmode]").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
}));
document.getElementById("viewBtn").addEventListener("click", (e) => { pView = (pView+1)%3; e.currentTarget.textContent = viewNames[pView]; });
document.getElementById("replayBtn").addEventListener("click", () => initPortrait(true));
window.addEventListener("resize", () => initPortrait(false));

// Stack + Projects Filtering
let activeFilter = "All";
const stackGrid = document.getElementById("stackGrid");
DATA.config.stack.forEach(t => {
  const btn = document.createElement("button");
  btn.className = "tool";
  const theme = document.documentElement.getAttribute("data-theme");
  btn.innerHTML = \`<svg viewBox="0 0 24 24"><path d="\${t.path}" fill="\${theme==='dark'?t.darkHex:t.lightHex}"/></svg><span>\${t.name}</span>\`;
  btn.addEventListener("click", () => {
    const langMatch = ["Python","Swift","TypeScript","Kotlin"].includes(t.name) ? t.name : "All";
    setFilter(langMatch);
    document.querySelectorAll(".tool").forEach(x => x.classList.remove("selected"));
    btn.classList.add("selected");
    document.getElementById("stackHint").textContent = \`Selected: \${t.name}\` + (langMatch!=="All" ? \` · filtering \${langMatch} projects\` : "");
  });
  stackGrid.appendChild(btn);
});

const langsList = ["All", ...new Set(DATA.allProjects.map(p => p.language))];
const filterBar = document.getElementById("projFilters");
function setFilter(lang) {
  activeFilter = lang;
  filterBar.querySelectorAll("button").forEach(b => b.classList.toggle("active", b.textContent === lang));
  const list = lang === "All" ? DATA.allProjects : DATA.allProjects.filter(p => p.language === lang);
  document.getElementById("projGrid").innerHTML = list.map(p => \`
    <a class="proj" href="\${p.url}" target="_blank" rel="noopener">
      <div class="proj-title"><span>\${p.name}</span><span style="color:var(--bright)">↗</span></div>
      <div class="proj-desc">\${p.description}</div>
      <div class="tags">\${p.tags.map(t => \`<span class="tag">\${t}</span>\`).join("")}<span class="tag" style="color:var(--bright)">\${p.language}</span></div>
    </a>\`).join("");
}
langsList.forEach(l => {
  const b = document.createElement("button");
  b.className = "btn" + (l==="All"?" active":"");
  b.style.cssText = "padding:4px 10px;font-size:10px;";
  b.textContent = l;
  b.addEventListener("click", () => setFilter(l));
  filterBar.appendChild(b);
});
setFilter("All");

// Charts (Area, Donut, Radar, Platform Mix, Gauge, Heatmap)
const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const lColors = { Python:"#3b82f6", TypeScript:"#38bdf8", CSS:"#818cf8", "Jupyter Notebook":"#f97316", JavaScript:"#94a3b8", Swift:"#f05138", Kotlin:"#a87ffb" };
let showTarget = false, gaugeMode = 0, showLongest = false;

function renderAllCharts() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  // Monthly aggregates
  const map = new Map();
  let activeDays = 0, peakDay = { date:"", count:0 };
  for (const d of DATA.gh.calendar.days) {
    const ym = d.date.slice(0,7);
    map.set(ym, (map.get(ym)||0) + d.count);
    if (d.count > 0) activeDays++;
    if (d.count > peakDay.count) peakDay = d;
  }
  const monthly = [...map.entries()].sort().slice(-12).map(([ym,count]) => ({ label:mNames[Number(ym.slice(5,7))-1], ym, count }));
  const maxM = Math.max(...monthly.map(m => m.count), 1);

  // Area Chart
  const area = document.getElementById("areaSvg");
  const ptsA = monthly.map((m, i) => ({ x: 32 + (i / Math.max(1, monthly.length-1)) * 484, y: 190 - (m.count / maxM) * 150, m }));
  let ld = ptsA.length ? \`M\${ptsA[0].x},\${ptsA[0].y}\` : "";
  for (let i = 0; i < ptsA.length - 1; i++) {
    const p0=ptsA[Math.max(0,i-1)], p1=ptsA[i], p2=ptsA[i+1], p3=ptsA[Math.min(ptsA.length-1,i+2)];
    ld += \` C\${p1.x+(p2.x-p0.x)/6},\${p1.y+(p2.y-p0.y)/6} \${p2.x-(p3.x-p1.x)/6},\${p2.y-(p3.y-p1.y)/6} \${p2.x},\${p2.y}\`;
  }
  const ad = ld + \` L516,190 L32,190 Z\`;
  area.innerHTML = \`<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity=".4"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    <path d="\${ad}" fill="url(#ag)"/><path d="\${ld}" fill="none" stroke="var(--bright)" stroke-width="2.4"/>
    \${ptsA.map(p => \`<circle class="ap" cx="\${p.x}" cy="\${p.y}" r="5" fill="var(--bright)" stroke="var(--card)" stroke-width="2" style="cursor:pointer" data-tip="\${p.m.label}: <b>\${p.m.count}</b> commits"/><text x="\${p.x}" y="214" text-anchor="middle" font-size="10" fill="var(--muted)">\${p.m.label}</text>\`).join("")}\`;
  area.querySelectorAll(".ap").forEach(el => {
    el.addEventListener("pointermove", e => showTip(el.dataset.tip, e));
    el.addEventListener("pointerleave", hideTip);
  });

  // Donut Ring
  const raw = DATA.gh.languages.slice(0, 5);
  const totB = raw.reduce((a,b) => a + b.size, 0) || 1;
  let rem = 100;
  const ls = raw.map((l,i) => { const pct = i===raw.length-1 ? rem : Math.round(l.size/totB*100); rem -= pct; return { ...l, pct, col:lColors[l.name]||"#3b9eff" }; });
  const r = 68, circ = 2*Math.PI*r; let off = 0;
  const donut = document.getElementById("donutSvg");
  donut.innerHTML = ls.map((l,i) => {
    const seg = Math.max(0, l.pct/100*circ - 3), cur = -off; off += l.pct/100*circ;
    return \`<circle data-i="\${i}" cx="95" cy="95" r="\${r}" fill="none" stroke="\${l.col}" stroke-width="22" stroke-dasharray="\${seg} \${circ-seg}" stroke-dashoffset="\${cur}" transform="rotate(-90 95 95)" style="cursor:pointer;transition:opacity 150ms"/>\`;
  }).join("") + \`<text id="dcNum" x="95" y="96" text-anchor="middle" font-size="28" font-weight="700" fill="var(--text)">\${DATA.gh.languages.length}</text><text id="dcLbl" x="95" y="116" text-anchor="middle" font-size="10" fill="var(--muted)">LANGUAGES</text>\`;
  const langList = document.getElementById("langList");
  langList.innerHTML = ls.map((l,i) => \`<div class="lang-row" data-i="\${i}"><div class="lang-top"><span>\${l.name}</span><strong style="color:\${l.col}">\${l.pct}%</strong></div><div class="bar-bg"><div class="bar-fill" style="width:\${l.pct}%;background:\${l.col}"></div></div></div>\`).join("");
  const focusLang = (idx) => {
    donut.querySelectorAll("circle").forEach((c,ci) => c.style.opacity = idx===null || ci===idx ? "1" : "0.28");
    langList.querySelectorAll(".lang-row").forEach((rw,ri) => rw.classList.toggle("active", ri===idx));
    document.getElementById("dcNum").textContent = idx===null ? DATA.gh.languages.length : ls[idx].pct + "%";
    document.getElementById("dcLbl").textContent = idx===null ? "LANGUAGES" : ls[idx].name.toUpperCase();
  };
  donut.querySelectorAll("circle").forEach(c => { c.addEventListener("pointerenter", () => focusLang(+c.dataset.i)); c.addEventListener("pointerleave", () => focusLang(null)); });
  langList.querySelectorAll(".lang-row").forEach(rw => { rw.addEventListener("pointerenter", () => focusLang(+rw.dataset.i)); rw.addEventListener("pointerleave", () => focusLang(null)); });

  // Radar
  const axes = [
    ["AI / ML", 0.90, 0.97], ["Mobile", 0.84, 0.94], ["Web / TS", 0.88, 0.95],
    ["Data & Geo", 0.78, 0.89], ["Cloud/Ops", 0.66, 0.86], ["Games", 0.72, 0.84]
  ];
  const rcx=160, rcy=112, mR=74;
  const polyStr = (idx) => axes.map((a,i) => { const ang=-Math.PI/2+i/axes.length*Math.PI*2, rr=mR*a[idx]; return \`\${rcx+Math.cos(ang)*rr},\${rcy+Math.sin(ang)*rr}\`; }).join(" ");
  const gridP = [0.33,0.66,1].map(sc => \`<polygon points="\${axes.map((a,i)=>{const ang=-Math.PI/2+i/axes.length*Math.PI*2;return \`\${rcx+Math.cos(ang)*mR*sc},\${rcy+Math.sin(ang)*mR*sc}\`;}).join(" ")}" fill="none" stroke="var(--grid)"/>\`).join("");
  document.getElementById("radarSvg").innerHTML = gridP +
    (showTarget ? \`<polygon points="\${polyStr(2)}" fill="none" stroke="#34d399" stroke-width="1.6" stroke-dasharray="4 4"/>\` : "") +
    \`<polygon points="\${polyStr(1)}" fill="var(--accent)" fill-opacity=".22" stroke="var(--bright)" stroke-width="2"/>\` +
    axes.map((a,i) => {
      const ang=-Math.PI/2+i/axes.length*Math.PI*2, vx=rcx+Math.cos(ang)*mR*a[1], vy=rcy+Math.sin(ang)*mR*a[1], lx=rcx+Math.cos(ang)*(mR+22), ly=rcy+Math.sin(ang)*(mR+17)+3;
      return \`<text x="\${lx}" y="\${ly}" text-anchor="middle" font-size="10" fill="var(--muted)">\${a[0]}</text><circle class="rv" cx="\${vx}" cy="\${vy}" r="4.5" fill="var(--bright)" style="cursor:pointer" data-tip="\${a[0]}: <b>\${Math.round(a[1]*100)}%</b> (target \${Math.round(a[2]*100)}%)"/>\`;
    }).join("");
  document.querySelectorAll(".rv").forEach(el => { el.addEventListener("pointermove", e => showTip(el.dataset.tip, e)); el.addEventListener("pointerleave", hideTip); });

  // Platform Bars (divided across ALL tracked language bytes!)
  const allB = DATA.gh.languages.reduce((a,b) => a + b.size, 0) || 1;
  const sum = (arr) => Math.round(DATA.gh.languages.filter(l => arr.includes(l.name)).reduce((a,b)=>a+b.size,0)/allB*100);
  const pb = [
    ["Web & TypeScript", sum(["TypeScript","JavaScript","HTML","CSS"]), "#38bdf8"],
    ["AI / ML & Python", sum(["Python","Jupyter Notebook"]), "#3b82f6"],
    ["Native Mobile", sum(["Swift","Kotlin","Dart"]), "#a87ffb"]
  ];
  document.getElementById("platformBars").innerHTML = pb.map(([lbl,pct,col]) => \`<div><div class="lang-top"><span>\${lbl}</span><strong style="color:\${col}">\${pct}%</strong></div><div class="bar-bg" style="height:10px;"><div class="bar-fill" style="width:\${pct}%;background:\${col}"></div></div></div>\`).join("");

  // Cadence Gauge
  const gModes = [
    ["ACTIVE DAYS", activeDays, 120, "out of 365 days"],
    ["PEAK BURST", peakDay.count, 25, peakDay.date],
    ["LONGEST STREAK", DATA.gh.calendar.longestStreak.length, 30, "consecutive days"]
  ];
  const [gLbl, gVal, gMax, gSub] = gModes[gaugeMode];
  const gr = 74, semi = Math.PI*gr, gl = Math.min(1, gVal/gMax)*semi;
  document.getElementById("gaugeSvg").innerHTML = \`
    <path d="M\${130-gr},132 A\${gr},\${gr} 0 0,1 \${130+gr},132" fill="none" stroke="var(--empty)" stroke-width="16" stroke-linecap="round"/>
    <path d="M\${130-gr},132 A\${gr},\${gr} 0 0,1 \${130+gr},132" fill="none" stroke="var(--bright)" stroke-width="16" stroke-linecap="round" stroke-dasharray="\${gl} \${semi}"/>
    <text x="130" y="114" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">\${gVal}</text>
    <text x="130" y="136" text-anchor="middle" font-size="10.5" fill="var(--muted)">\${gLbl}</text>
    <text x="130" y="162" text-anchor="middle" font-size="11" fill="var(--bright)">\${gSub}</text>\`;

  // Heatmap
  const hm = document.getElementById("hmGrid");
  const lss = DATA.gh.calendar.longestStreak;
  const lvlCols = ["var(--empty)","var(--l1)","var(--l2)","var(--l3)","var(--l4)"];
  hm.innerHTML = DATA.gh.calendar.days.map(d => {
    const inS = showLongest && lss.start && d.date >= lss.start && d.date <= lss.end;
    return \`<div class="hm-cell \${inS?'streak-hi':''}" style="background:\${lvlCols[Math.min(4,d.level)]}" data-tip="\${d.date}: <b>\${d.count}</b> contributions"></div>\`;
  }).join("");
  hm.querySelectorAll(".hm-cell").forEach(el => { el.addEventListener("pointermove", e => showTip(el.dataset.tip, e)); el.addEventListener("pointerleave", hideTip); });
}

document.getElementById("radarToggle").addEventListener("click", (e) => { showTarget = !showTarget; e.currentTarget.textContent = showTarget ? "Hide Target" : "Show Target"; renderAllCharts(); });
document.getElementById("gaugeBtn").addEventListener("click", () => { gaugeMode = (gaugeMode + 1) % 3; renderAllCharts(); });
document.getElementById("streakToggle").addEventListener("click", (e) => { showLongest = !showLongest; e.currentTarget.classList.toggle("active", showLongest); renderAllCharts(); });

// Links (Email copies to clipboard!)
const linksRow = document.getElementById("linksRow");
DATA.config.links.forEach(l => {
  const isMail = l.url.startsWith("mailto:");
  const el = document.createElement(isMail ? "button" : "a");
  el.className = "link-btn";
  if (!isMail) { el.href = l.url; el.target = "_blank"; el.rel = "noopener"; }
  else { el.addEventListener("click", () => { navigator.clipboard?.writeText("rajjagtap20320@gmail.com"); showToast("Copied: rajjagtap20320@gmail.com"); }); }
  el.innerHTML = \`<span class="link-left"><svg viewBox="0 0 24 24"><path d="\${l.path}" fill="\${l.darkHex}"/></svg><span>\${l.label}</span></span><span style="color:var(--bright)">\${isMail ? "copy" : "↗"}</span>\`;
  linksRow.appendChild(el);
});

initPortrait(true);
requestAnimationFrame(tickPortrait);
renderAllCharts();
</script>
</body>
</html>
`;

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, html, "utf8");
console.log(`Built interactive dashboard ${outPath} (${(Buffer.byteLength(html)/1024).toFixed(1)} KB)`);
