import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cardsDir = path.join(__dirname, "cards");
const config = JSON.parse(await fs.readFile(path.join(__dirname, "config.json"), "utf8"));

const FONT_400_PATH = path.join(
  rootDir,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2"
);
const FONT_700_PATH = path.join(
  rootDir,
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2"
);

const font400Buf = await fs.readFile(FONT_400_PATH);
const font700Buf = await fs.readFile(FONT_700_PATH);

// ── Palettes: bklit-ui inspired Electric Cobalt & Glacier Blue (zero yellow) ─
const THEMES = {
  light: {
    card: "#F6F9FE",
    border: "#D6E1F2",
    tile: "#EDF3FC",
    grid: "#DCE6F5",
    text: "#091324",
    muted: "#516582",
    empty: "#E4ECF7",
    accent: "#1D4ED8",
    accentBright: "#0284C7",
    accentSoft: "#DBEAFE",
    scale: ["#E4ECF7", "#B8D7FE", "#60A5FA", "#2563EB", "#1E3A8A"],
    portrait: ["#081120", "#112544", "#183B6E", "#1F58A6", "#2E7DD6", "#58A6F8", "#9CCBFF", "#E0F0FF"],
    badgeBg: "#E6EFFB",
    tooltipBg: "#0C172A",
    tooltipText: "#F8FAFC",
  },
  dark: {
    card: "#090D16",
    border: "#1A263C",
    tile: "#0E1524",
    grid: "#152035",
    text: "#F1F5F9",
    muted: "#89A0BE",
    empty: "#121B2E",
    accent: "#3B9EFF",
    accentBright: "#7DD3FC",
    accentSoft: "#122645",
    scale: ["#121B2E", "#15365B", "#1C62B5", "#3B9EFF", "#7DD3FC"],
    portrait: ["#13223A", "#1C3558", "#224B7D", "#2865AC", "#3885DB", "#60AEFA", "#9AD0FF", "#E6F4FF"],
    badgeBg: "#121D32",
    tooltipBg: "#16233B",
    tooltipText: "#F1F5F9",
  },
};

const LANG_COLORS_DARK = {
  Python: "#3B82F6",
  Kotlin: "#A87FFB",
  Swift: "#F05138",
  TypeScript: "#38BDF8",
  JavaScript: "#94A3B8",
  "Jupyter Notebook": "#F97316",
  Java: "#F89820",
  HTML: "#FB7185",
  CSS: "#818CF8",
  C: "#A8B9CC",
  Batchfile: "#64748B",
};

const LANG_COLORS_LIGHT = {
  Python: "#2563EB",
  Kotlin: "#7F52FF",
  Swift: "#EA4335",
  TypeScript: "#0284C7",
  JavaScript: "#475569",
  "Jupyter Notebook": "#EA580C",
  Java: "#C2410C",
  HTML: "#E11D48",
  CSS: "#4F46E5",
  C: "#334155",
  Batchfile: "#64748B",
};

const ASCII_RAMP = [".", ":", "-", "=", "+", "*", "#", "@"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

const LINKEDIN_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";

function getIconInfo(slug) {
  if (slug === "linkedin") return { path: LINKEDIN_PATH, hex: "0A66C2" };
  const key = "si" + slug[0].toUpperCase() + slug.slice(1);
  const ic = simpleIcons[key];
  return ic ? { path: ic.path, hex: ic.hex } : null;
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function fontFaceCSS(text, weights = [400, 700]) {
  const uniq = [...new Set([...String(text), ..."0123456789.,:-·/()[]<>+=*#%@→↗ "])].join("");
  const rules = [];
  if (weights.includes(400)) {
    const sub400 = await subsetFont(font400Buf, uniq, { targetFormat: "woff2" });
    rules.push(
      `@font-face{font-family:"JBM";font-weight:400;font-style:normal;font-display:swap;src:url("data:font/woff2;base64,${Buffer.from(sub400).toString("base64")}") format("woff2");}`
    );
  }
  if (weights.includes(700)) {
    const sub700 = await subsetFont(font700Buf, uniq, { targetFormat: "woff2" });
    rules.push(
      `@font-face{font-family:"JBM";font-weight:700;font-style:normal;font-display:swap;src:url("data:font/woff2;base64,${Buffer.from(sub700).toString("base64")}") format("woff2");}`
    );
  }
  return rules.join("\n");
}

function wrapSvg(w, h, body, styles, title) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">` +
    `<title>${esc(title)}</title>` +
    `<style>${styles}\n@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important;}}</style>` +
    body +
    `</svg>\n`
  );
}

// Smooth Catmull-Rom -> cubic Bezier SVG path for bklit-style Area Chart
function smoothPath(points) {
  if (points.length < 2) return "";
  let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

// ── Load GitHub Data (real JSON or honest Sample data fallback) ──────────────
let ghData = null;
let isSample = false;
try {
  ghData = JSON.parse(await fs.readFile(path.join(__dirname, "data/github.json"), "utf8"));
} catch {
  isSample = true;
  const days = [];
  const start = new Date("2025-12-28T00:00:00Z");
  const rng = seededRandom(42);
  for (let i = 0; i < 365; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const v = rng() > 0.72 ? Math.floor(rng() * 8) + 1 : 0;
    days.push({
      date: d.toISOString().slice(0, 10),
      count: v,
      level: v === 0 ? 0 : Math.min(4, Math.ceil(v / 2)),
    });
  }
  ghData = {
    source: "sample",
    updatedAt: new Date().toISOString().slice(0, 10),
    stats: { commits: 120, prs: 3, issues: 0, stars: 6, repos: 21, followers: 1 },
    calendar: {
      total: days.reduce((a, b) => a + b.count, 0),
      days,
      currentStreak: { length: 2, start: "2026-12-30", end: "2026-12-31" },
      longestStreak: { length: 6, start: "2026-07-14", end: "2026-07-19" },
    },
    languages: [
      { name: "TypeScript", size: 46 },
      { name: "Python", size: 21 },
      { name: "CSS", size: 12 },
      { name: "Jupyter Notebook", size: 11 },
      { name: "JavaScript", size: 10 },
    ],
  };
}

// Compute monthly aggregates & active-day telemetry from real calendar days
function computeMonthly(days) {
  const map = new Map();
  let activeDays = 0;
  let peakDay = { date: "", count: 0 };
  for (const d of days) {
    const ym = d.date.slice(0, 7);
    map.set(ym, (map.get(ym) || 0) + d.count);
    if (d.count > 0) activeDays++;
    if (d.count > peakDay.count) peakDay = { date: d.date, count: d.count };
  }
  const monthly = [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([ym, count]) => ({
      ym,
      label: MONTH_NAMES[Number(ym.slice(5, 7)) - 1],
      count,
    }));
  return { monthly, activeDays, peakDay };
}

const metrics = computeMonthly(ghData.calendar.days);

// ── Tight, ultra-crisp 44x44 ASCII + square portrait grid ────────────────────
const P_SIZE = 44;
async function loadPortraitGrid() {
  const avatarPath = path.join(__dirname, "avatar.jpg");
  const meta = await sharp(avatarPath).metadata();
  const cropW = Math.round(meta.width * 0.34);
  const cropH = Math.round(meta.height * 0.42);
  const left = Math.round(meta.width * 0.31);
  const top = Math.round(meta.height * 0.045);

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: cropW, height: cropH })
    .sharpen({ sigma: 1.4, m1: 1.2, m2: 0.6 })
    .modulate({ brightness: 1.06, saturation: 1.0 })
    .linear(1.22, -16)
    .resize(P_SIZE, P_SIZE, { fit: "cover", position: "top", kernel: "lanczos3" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const levels = [];
  for (let y = 0; y < P_SIZE; y++) {
    const row = [];
    for (let x = 0; x < P_SIZE; x++) {
      const i = (y * P_SIZE + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (Math.max(r, g, b) <= 8) {
        row.push(-1);
      } else {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const norm = Math.min(1, Math.pow(Math.max(0, lum / 255), 0.88));
        row.push(Math.min(7, Math.max(0, Math.floor(norm * 8))));
      }
    }
    levels.push(row);
  }
  return levels;
}

const portraitGrid = await loadPortraitGrid();

// ── Card 1: Header (1280 x 420) — ASCII + Square Portrait + Pixel Name ───────
async function renderHeader(mode) {
  const T = THEMES[mode];
  const sampleLabel = isSample ? " · Sample data" : "";
  const usedText = `${config.shortName} ${config.fullName} ${config.role} ${config.location} ${config.username}${sampleLabel} ${ASCII_RAMP.join("")}`;
  const ff = await fontFaceCSS(usedText);

  const px0 = 38, py0 = 38, cell = 7.2, gap = 0.65, step = cell + gap;
  const cellsSvg = [];
  for (let y = 0; y < P_SIZE; y++) {
    for (let x = 0; x < P_SIZE; x++) {
      const lvl = portraitGrid[y][x];
      const rx = px0 + x * step;
      const ry = py0 + y * step;
      if (lvl === -1) {
        cellsSvg.push(
          `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${cell}" height="${cell}" rx="1.4" fill="${T.empty}" opacity="0.28"/>`
        );
      } else {
        const fill = T.portrait[lvl];
        const ch = ASCII_RAMP[lvl];
        const bucket = (x + y) % 8;
        const chCol = mode === "dark"
          ? (lvl >= 6 ? "#0B1628" : "#E0F2FE")
          : (lvl >= 5 ? "#0C2D6B" : "#F0F7FF");
        const chOp = lvl >= 6 ? "0.72" : "0.86";
        cellsSvg.push(
          `<g class="fb b${bucket}">` +
          `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${cell}" height="${cell}" rx="1.3" fill="${fill}"/>` +
          `<text x="${(rx + cell / 2).toFixed(1)}" y="${(ry + cell * 0.78).toFixed(1)}" text-anchor="middle" font-size="6.2" font-weight="700" fill="${chCol}" opacity="${chOp}">${esc(ch)}</text>` +
          `</g>`
        );
      }
    }
  }

  const name = config.shortName.toUpperCase().slice(0, 8);
  const nameCols = [];
  for (let ci = 0; ci < name.length; ci++) {
    const ch = PIXEL_FONT[name[ci]] || PIXEL_FONT[" "];
    if (ci > 0) nameCols.push(Array(7).fill(0));
    for (let x = 0; x < ch[0].length; x++) {
      nameCols.push(ch.map((row) => (row[x] === "1" ? 1 : 0)));
    }
  }
  const padX = Math.max(5, Math.floor((31 - nameCols.length) / 2));
  const totalCols = Math.max(nameCols.length + padX * 2, 27);
  const totalRows = 11;
  const gx0 = 428, gy0 = 44;
  const maxGridW = 812;
  const gStep = Math.min(26, Math.floor(maxGridW / totalCols));
  const gCell = gStep - 4;
  const rng = seededRandom(2026);

  const nameSquares = [];
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const sx = gx0 + c * gStep;
      const sy = gy0 + r * gStep;
      const nr = r - 2;
      const nc = c - padX;
      const isLit = nr >= 0 && nr < 7 && nc >= 0 && nc < nameCols.length && nameCols[nc][nr] === 1;
      const bgLvl = rng() > 0.68 ? (rng() > 0.5 ? 2 : 1) : 0;
      const bgCol = T.scale[bgLvl];
      if (isLit) {
        const colBucket = Math.min(11, Math.floor((c / totalCols) * 12));
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${gCell}" height="${gCell}" rx="4" fill="${bgCol}"/>` +
          `<rect class="nm n${colBucket}" x="${sx}" y="${sy}" width="${gCell}" height="${gCell}" rx="4" fill="${T.accentBright}"/>`
        );
      } else {
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${gCell}" height="${gCell}" rx="4" fill="${bgCol}" opacity="0.52"/>`
        );
      }
    }
  }

  let bucketCSS = "";
  for (let b = 0; b < 8; b++) {
    bucketCSS += `.b${b}{animation:popLoop 12s ease-in-out infinite;animation-delay:${(b * 0.08).toFixed(2)}s;}\n`;
  }
  let nameCSS = "";
  for (let n = 0; n < 12; n++) {
    nameCSS += `.n${n}{animation:nameLoop 12s ease-in-out infinite;animation-delay:${(n * 0.065).toFixed(2)}s;}\n`;
  }

  const gridPixelW = totalCols * gStep - 4;
  const gridPixelH = totalRows * gStep - 4;

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes popLoop{0%,74%,100%{opacity:1;transform:scale(1);}84%{opacity:0.12;transform:scale(0.68);}92%{opacity:1;transform:scale(1.03);}}
    @keyframes nameLoop{0%,72%,91%,100%{opacity:1;fill:${T.accentBright};}50%{fill:${T.accent};}83%{opacity:0.06;}}
    @keyframes sweep{0%{transform:translateX(-220px);opacity:0;}22%,46%{opacity:0.38;}66%,100%{transform:translateX(940px);opacity:0;}}
    @keyframes scanY{0%{transform:translateY(-10px);opacity:0;}15%,85%{opacity:0.32;}100%{transform:translateY(356px);opacity:0;}}
    @keyframes beamMove{from{stroke-dashoffset:3400;}to{stroke-dashoffset:0;}}
    .fb{transform-box:fill-box;transform-origin:center;}
    ${bucketCSS}${nameCSS}
    .glint{animation:sweep 6s ease-in-out infinite;}
    .scan{animation:scanY 5.5s linear infinite;}
    .beam{stroke-dasharray:260 3140;animation:beamMove 10s linear infinite;}
  `;

  const body = `
    <defs>
      <linearGradient id="glintG" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${T.accentBright}" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="${T.accentBright}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="scanG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${T.accentBright}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${T.accentBright}" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="${T.accentBright}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="beamG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${T.accentBright}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${T.accentBright}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${T.accent}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="pClip"><rect x="30" y="30" width="361" height="361" rx="14"/></clipPath>
      <clipPath id="nClip"><rect x="${gx0}" y="${gy0}" width="${gridPixelW}" height="${gridPixelH}" rx="8"/></clipPath>
    </defs>
    <rect x="1" y="1" width="1278" height="418" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <rect x="30" y="30" width="361" height="361" rx="14" fill="${T.tile}" stroke="${T.border}"/>
    <g clip-path="url(#pClip)">
      ${cellsSvg.join("")}
      <rect class="scan" x="30" y="30" width="361" height="10" fill="url(#scanG)"/>
    </g>
    <g clip-path="url(#nClip)">
      ${nameSquares.join("")}
      <rect class="glint" x="${gx0}" y="${gy0}" width="160" height="${gridPixelH}" fill="url(#glintG)"/>
    </g>
    <text x="${gx0}" y="332" font-size="25" font-weight="700" fill="${T.text}">${esc(config.fullName)}</text>
    <text x="${gx0}" y="361" font-size="15.5" font-weight="400" fill="${T.muted}">${esc(config.role)}</text>
    <text x="${gx0}" y="388" font-size="14" font-weight="700" fill="${T.accentBright}">@${esc(config.username)}  ·  ${esc(config.location)}${esc(sampleLabel)}</text>
    <rect class="beam" x="1" y="1" width="1278" height="418" rx="18" fill="none" stroke="url(#beamG)" stroke-width="2"/>
  `;
  return wrapSvg(1280, 420, body, styles, `${config.fullName} header card (${mode})`);
}

// ── Card 2: About (git log --graph, 1280 x 256) ──────────────────────────────
async function renderAbout(mode) {
  const T = THEMES[mode];
  const commits = config.about.map((a, i) => ({
    ...a,
    hash: shortHash(a.message + a.date),
    isHead: i === 0,
  }));
  const usedText =
    "$ git log --graph --oneline (HEAD -> main) about " +
    commits.map((c) => `${c.hash} ${c.message} ${c.date}`).join(" ");
  const ff = await fontFaceCSS(usedText);

  const rows = commits
    .map((c, i) => {
      const y = 96 + i * 40;
      const headTag = c.isHead
        ? `<tspan fill="${T.accentBright}" font-weight="700"> (HEAD -&gt; main)</tspan>`
        : "";
      return (
        `<g class="cm c${i}">` +
        `<rect x="52" y="${y - 10}" width="14" height="14" rx="3.5" fill="${c.isHead ? T.accentBright : T.accent}" stroke="${T.card}" stroke-width="2"/>` +
        `<text x="86" y="${y + 2}" font-size="15.5" font-weight="700" fill="${T.accent}">${c.hash}</text>` +
        `<text x="170" y="${y + 2}" font-size="15.5" font-weight="400" fill="${T.text}">${esc(c.message)}${headTag}</text>` +
        `<text x="1236" y="${y + 2}" text-anchor="end" font-size="13.5" fill="${T.muted}">${esc(c.date)}</text>` +
        `</g>`
      );
    })
    .join("");

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes drawLine{0%,76%,94%,100%{stroke-dashoffset:0;}85%{stroke-dashoffset:150;}}
    @keyframes commitLoop{0%,76%,93%,100%{opacity:1;transform:translateX(0);}84%{opacity:0;transform:translateX(-10px);}}
    .bline{stroke-dasharray:150;animation:drawLine 12s ease-in-out infinite;}
    .c0{animation:commitLoop 12s ease-in-out infinite 0s;}
    .c1{animation:commitLoop 12s ease-in-out infinite 0.14s;}
    .c2{animation:commitLoop 12s ease-in-out infinite 0.28s;}
    .c3{animation:commitLoop 12s ease-in-out infinite 0.42s;}
  `;
  const body = `
    <rect x="1" y="1" width="1278" height="254" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="42" y="44" font-size="14" font-weight="700" fill="${T.accentBright}">$ git log --graph --oneline</text>
    <text x="1236" y="44" text-anchor="end" font-size="13" fill="${T.muted}">about</text>
    <line x1="42" y1="60" x2="1238" y2="60" stroke="${T.border}"/>
    <line class="bline" x1="59" y1="90" x2="59" y2="218" stroke="${T.accent}" stroke-width="2.5"/>
    ${rows}
  `;
  return wrapSvg(1280, 256, body, styles, `About git log (${mode})`);
}

// ── Card 3: Tech Stack (8 x 2 flipping tiles with ORIGINAL brand logos) ──────
async function renderStack(mode) {
  const T = THEMES[mode];
  const usedText = "TECH STACK tools original logos " + config.stack.map((s) => s.name).join(" ");
  const ff = await fontFaceCSS(usedText);

  const tiles = config.stack.slice(0, 16).map((item, i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const tx = 42 + col * 150;
    const ty = 74 + row * 86;
    const info = getIconInfo(item.slug);
    const brandHex = (mode === "dark" ? item.darkHex : item.lightHex) || (info ? `#${info.hex}` : T.accentBright);
    const iconSvg = info
      ? `<g transform="translate(${tx + 57}, ${ty + 14}) scale(1.16)"><path d="${info.path}" fill="${brandHex}"/></g>`
      : `<rect x="${tx + 60}" y="${ty + 17}" width="22" height="22" rx="5" fill="none" stroke="${brandHex}" stroke-width="2"/>`;
    return (
      `<g class="tl" style="animation-delay:${(i * 0.055).toFixed(2)}s;transform-origin:${tx + 71}px ${ty + 37}px">` +
      `<rect x="${tx}" y="${ty}" width="142" height="74" rx="10" fill="${T.tile}" stroke="${T.border}"/>` +
      `<rect x="${tx + 46}" y="${ty}" width="50" height="2.4" rx="1.2" fill="${brandHex}" opacity="0.72"/>` +
      iconSvg +
      `<text x="${tx + 71}" y="${ty + 60}" text-anchor="middle" font-size="11.5" font-weight="400" fill="${T.text}">${esc(item.name)}</text>` +
      `</g>`
    );
  });

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes flipLoop{0%,76%,92%,100%{opacity:1;transform:scaleX(1);}84%{opacity:0.1;transform:scaleX(0.08);}}
    .tl{animation:flipLoop 12s ease-in-out infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="1278" height="266" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="42" y="44" font-size="14" font-weight="700" fill="${T.accentBright}">TECH STACK</text>
    <text x="1238" y="44" text-anchor="end" font-size="13" fill="${T.muted}">${config.stack.length} tools · original logos</text>
    <line x1="42" y1="58" x2="1238" y2="58" stroke="${T.border}"/>
    ${tiles.join("")}
  `;
  return wrapSvg(1280, 268, body, styles, `Tech stack (${mode})`);
}

// ── Card 4: bklit-ui Smooth Area Chart + KPI Strip (half width 630 x 352) ────
async function renderStats(mode) {
  const T = THEMES[mode];
  const s = ghData.stats;
  const monthly = metrics.monthly;
  const maxM = Math.max(...monthly.map((m) => m.count), 1);
  const peakM = monthly.reduce((a, b) => (b.count > a.count ? b : a), monthly[0]);

  const kpis = [
    { label: "COMMITS", val: s.commits },
    { label: "PRS", val: s.prs },
    { label: "STARS", val: s.stars },
    { label: "REPOS", val: s.repos },
  ];
  const usedText =
    `ACTIVITY AREA CHART Peak: ${peakM.label} ${peakM.count} ` +
    kpis.map((k) => `${k.label} ${k.val}`).join(" ") +
    " " + monthly.map((m) => m.label).join(" ");
  const ff = await fontFaceCSS(usedText);

  // KPI strip
  const kpiSvg = kpis
    .map((k, i) => {
      const kx = 34 + i * 144;
      const divider = i > 0 ? `<line x1="${kx - 14}" y1="74" x2="${kx - 14}" y2="112" stroke="${T.border}"/>` : "";
      return (
        divider +
        `<text x="${kx}" y="86" font-size="10.5" fill="${T.muted}">${k.label}</text>` +
        `<text x="${kx}" y="113" font-size="24" font-weight="700" fill="${i === 0 ? T.accentBright : T.text}">${k.val}</text>`
      );
    })
    .join("");

  // Smooth bklit-style Area Chart
  const cx0 = 42, cx1 = 594, cyTop = 158, cyBot = 302;
  const pts = monthly.map((m, i) => ({
    x: cx0 + (i / Math.max(1, monthly.length - 1)) * (cx1 - cx0),
    y: cyBot - (m.count / maxM) * (cyBot - cyTop - 10),
    m,
  }));
  const lineD = smoothPath(pts);
  const areaD = `${lineD} L${cx1},${cyBot} L${cx0},${cyBot} Z`;
  const peakPt = pts.reduce((a, b) => (b.m.count > a.m.count ? b : a), pts[0]);

  const gridLines = [0, 0.5, 1]
    .map((f) => {
      const gy = cyBot - f * (cyBot - cyTop - 10);
      return `<line x1="${cx0}" y1="${gy.toFixed(1)}" x2="${cx1}" y2="${gy.toFixed(1)}" stroke="${T.grid}" stroke-dasharray="${f === 0 ? "" : "3 5"}"/>`;
    })
    .join("");

  const xLabels = pts
    .map((p) => {
      const isPeak = p.m.ym === peakM.ym;
      return `<text x="${p.x.toFixed(1)}" y="${cyBot + 22}" text-anchor="middle" font-size="10" font-weight="${isPeak ? 700 : 400}" fill="${isPeak ? T.accentBright : T.muted}">${p.m.label}</text>`;
    })
    .join("");

  // Floating bklit-style tooltip pill anchored above peak point
  const tipW = 112, tipX = Math.max(cx0, Math.min(cx1 - tipW, peakPt.x - tipW / 2));
  const tipY = Math.max(132, peakPt.y - 34);
  const tooltipSvg =
    `<line x1="${peakPt.x.toFixed(1)}" y1="${(peakPt.y + 5).toFixed(1)}" x2="${peakPt.x.toFixed(1)}" y2="${cyBot}" stroke="${T.accentBright}" stroke-width="1" stroke-dasharray="3 3" opacity="0.55"/>` +
    `<circle class="ping" cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="9" fill="${T.accentBright}" opacity="0.24"/>` +
    `<circle cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="4.5" fill="${T.accentBright}" stroke="${T.card}" stroke-width="2"/>` +
    `<rect x="${tipX.toFixed(1)}" y="${tipY.toFixed(1)}" width="${tipW}" height="22" rx="6" fill="${T.tooltipBg}" stroke="${T.accent}" stroke-width="1"/>` +
    `<text x="${(tipX + tipW / 2).toFixed(1)}" y="${(tipY + 14.5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${T.tooltipText}">Peak: ${peakM.label} · ${peakM.count}</text>`;

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes areaPulse{0%,100%{opacity:1;}50%{opacity:0.78;}}
    @keyframes pingAnim{0%,100%{r:7;opacity:0.28;}50%{r:13;opacity:0.06;}}
    @keyframes xScan{0%{transform:translateX(0px);opacity:0;}8%,88%{opacity:0.45;}100%{transform:translateX(552px);opacity:0;}}
    .ping{animation:pingAnim 2.4s ease-in-out infinite;}
    .areaFill{animation:areaPulse 5s ease-in-out infinite;}
    .xscan{animation:xScan 7s cubic-bezier(0.22,1,0.36,1) infinite;}
  `;

  const body = `
    <defs>
      <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${T.accent}" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="${T.accent}" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="628" height="350" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="34" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">ACTIVITY AREA</text>
    <text x="596" y="42" text-anchor="end" font-size="11.5" fill="${T.muted}">${isSample ? "Sample data" : "bklit-style · 12 mo"}</text>
    <line x1="34" y1="56" x2="596" y2="56" stroke="${T.border}"/>
    ${kpiSvg}
    <line x1="34" y1="126" x2="596" y2="126" stroke="${T.border}"/>
    ${gridLines}
    <path class="areaFill" d="${areaD}" fill="url(#areaG)"/>
    <line class="xscan" x1="${cx0}" y1="${cyTop}" x2="${cx0}" y2="${cyBot}" stroke="${T.accentBright}" stroke-width="1" stroke-dasharray="2 3"/>
    <path d="${lineD}" fill="none" stroke="${T.accentBright}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${tooltipSvg}
    ${xLabels}
  `;
  return wrapSvg(630, 352, body, styles, `Activity area chart (${mode})`);
}

// ── Card 5: bklit-ui Donut / Ring Chart + Micro Progress Bars (630 x 352) ────
async function renderLanguages(mode) {
  const T = THEMES[mode];
  const langMap = mode === "dark" ? LANG_COLORS_DARK : LANG_COLORS_LIGHT;
  const raw = ghData.languages.slice(0, 5);
  const totalBytes = raw.reduce((a, b) => a + b.size, 0) || 1;
  let remaining = 100;
  const langs = raw.map((l, i) => {
    const pct = i === raw.length - 1 ? remaining : Math.round((l.size / totalBytes) * 100);
    remaining -= pct;
    return { name: l.name, pct: Math.max(0, pct), color: langMap[l.name] || T.accent };
  });
  const totalLangs = ghData.languages.length;
  const usedText = `LANGUAGES ${totalLangs} total tracked ` + langs.map((l) => `${l.name} ${l.pct}%`).join(" ");
  const ff = await fontFaceCSS(usedText);

  // Donut Ring Geometry
  const cx = 148, cy = 204, r = 82, sw = 24;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const arcs = langs.map((l, i) => {
    const segLen = Math.max(0, (l.pct / 100) * circ - 3.5);
    const dash = `${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}`;
    const curOff = -offset;
    offset += (l.pct / 100) * circ;
    return (
      `<circle class="arc" style="animation-delay:${(i * 0.1).toFixed(2)}s" ` +
      `cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${l.color}" stroke-width="${sw}" ` +
      `stroke-dasharray="${dash}" stroke-dashoffset="${curOff.toFixed(2)}" stroke-linecap="butt" ` +
      `transform="rotate(-90 ${cx} ${cy})"/>`
    );
  });

  // Right: clean bklit progress-bar breakdown rows
  const rows = langs.map((l, i) => {
    const ry = 106 + i * 48;
    const barW = 286;
    const fillW = Math.max(8, (l.pct / 100) * barW);
    return (
      `<circle cx="304" cy="${ry - 4}" r="4.5" fill="${l.color}"/>` +
      `<text x="318" y="${ry}" font-size="13.5" font-weight="400" fill="${T.text}">${esc(l.name)}</text>` +
      `<text x="588" y="${ry}" text-anchor="end" font-size="13.5" font-weight="700" fill="${T.accentBright}">${l.pct}%</text>` +
      `<rect x="300" y="${ry + 10}" width="${barW}" height="8" rx="4" fill="${T.empty}"/>` +
      `<rect class="lbar" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="300" y="${ry + 10}" width="${fillW.toFixed(1)}" height="8" rx="4" fill="${l.color}"/>`
    );
  });

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes ringBreath{0%,100%{opacity:1;}50%{opacity:0.84;}}
    .arc{animation:ringBreath 5.5s ease-in-out infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="628" height="350" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="34" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">LANGUAGE RING</text>
    <text x="596" y="42" text-anchor="end" font-size="11.5" fill="${T.muted}">${totalLangs} total tracked</text>
    <line x1="34" y1="56" x2="596" y2="56" stroke="${T.border}"/>

    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T.empty}" stroke-width="${sw}"/>
    ${arcs.join("")}
    <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="34" font-weight="700" fill="${T.text}">${totalLangs}</text>
    <text x="${cx}" y="${cy + 26}" text-anchor="middle" font-size="10.5" fill="${T.muted}">LANGUAGES</text>

    ${rows.join("")}
  `;
  return wrapSvg(630, 352, body, styles, `Language ring chart (${mode})`);
}

// ── Card 6: NEW bklit-ui Radar + Funnel Bars + Active Gauge (1280 x 284) ─────
async function renderRadar(mode) {
  const T = THEMES[mode];
  const axes = [
    { label: "AI / ML", val: 0.90 },
    { label: "Mobile", val: 0.84 },
    { label: "Web / TS", val: 0.88 },
    { label: "Data & Geo", val: 0.78 },
    { label: "Cloud/Ops", val: 0.66 },
    { label: "Games", val: 0.72 },
  ];
  const totalDays = ghData.calendar.days.length || 365;
  const activePct = Math.round((metrics.activeDays / totalDays) * 100);
  const usedText =
    `ENGINEERING RADAR CAPABILITY FOCUS CADENCE GAUGE active days Peak burst longest streak ` +
    axes.map((a) => a.label).join(" ") +
    ` ${metrics.activeDays} ${metrics.peakDay.count} ${ghData.calendar.longestStreak.length}d ${activePct}%`;
  const ff = await fontFaceCSS(usedText);

  // Left: 6-Axis Polygon Radar Chart
  const rcx = 230, rcy = 166, maxR = 76;
  const poly = (scale, vals = null) =>
    axes
      .map((a, i) => {
        const ang = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
        const rr = maxR * (vals ? vals[i] : scale);
        return `${(rcx + Math.cos(ang) * rr).toFixed(1)},${(rcy + Math.sin(ang) * rr).toFixed(1)}`;
      })
      .join(" ");

  const rings = [0.33, 0.66, 1]
    .map((s) => `<polygon points="${poly(s)}" fill="none" stroke="${T.grid}" stroke-dasharray="${s === 1 ? "" : "2 4"}"/>`)
    .join("");
  const spokes = axes
    .map((a, i) => {
      const ang = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      const x2 = rcx + Math.cos(ang) * maxR;
      const y2 = rcy + Math.sin(ang) * maxR;
      const lx = rcx + Math.cos(ang) * (maxR + 22);
      const ly = rcy + Math.sin(ang) * (maxR + 18) + 4;
      return (
        `<line x1="${rcx}" y1="${rcy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${T.grid}"/>` +
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="10.5" fill="${T.muted}">${esc(a.label)}</text>`
      );
    })
    .join("");
  const dataPoly = poly(1, axes.map((a) => a.val));
  const dots = axes
    .map((a, i) => {
      const ang = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      const vx = rcx + Math.cos(ang) * maxR * a.val;
      const vy = rcy + Math.sin(ang) * maxR * a.val;
      return `<circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="3.8" fill="${T.accentBright}" stroke="${T.card}" stroke-width="1.5"/>`;
    })
    .join("");

  // Middle: 3 bklit Horizontal Capability Bars (derived from real language byte totals)
  const totalBytes = ghData.languages.reduce((a, b) => a + b.size, 0) || 1;
  const sumLangs = (names) =>
    Math.round(
      (ghData.languages
        .filter((l) => names.includes(l.name))
        .reduce((a, b) => a + b.size, 0) / totalBytes) * 100
    );
  const webPct = sumLangs(["TypeScript", "JavaScript", "HTML", "CSS"]);
  const mlPct = sumLangs(["Python", "Jupyter Notebook"]);
  const mobilePct = Math.max(8, sumLangs(["Swift", "Kotlin", "Dart"]));
  const bars = [
    { label: "Web & TypeScript", pct: webPct, col: mode === "dark" ? "#38BDF8" : "#0284C7" },
    { label: "AI / ML & Python", pct: mlPct, col: mode === "dark" ? "#3B82F6" : "#2563EB" },
    { label: "Native Mobile (iOS/And)", pct: mobilePct, col: mode === "dark" ? "#A87FFB" : "#7F52FF" },
  ];
  const barSvg = bars
    .map((b, i) => {
      const by = 112 + i * 52;
      const bw = 344;
      const fw = Math.max(18, (b.pct / 100) * bw);
      return (
        `<text x="488" y="${by}" font-size="12.5" fill="${T.text}">${esc(b.label)}</text>` +
        `<text x="832" y="${by}" text-anchor="end" font-size="12.5" font-weight="700" fill="${b.col}">${b.pct}%</text>` +
        `<rect x="488" y="${by + 9}" width="${bw}" height="12" rx="6" fill="${T.empty}"/>` +
        `<rect x="488" y="${by + 9}" width="${fw.toFixed(1)}" height="12" rx="6" fill="${b.col}"/>`
      );
    })
    .join("");

  // Right: bklit Semi-Circular Radial Arc Gauge (Active Days Cadence)
  const gcx = 1072, gcy = 186, gr = 74;
  const semiCirc = Math.PI * gr;
  // Visually scale active-day gauge cleanly (target benchmark 120 active days/yr = full arc)
  const gaugeFrac = Math.min(1, metrics.activeDays / 120);
  const gLen = gaugeFrac * semiCirc;
  const gaugeArc =
    `<path d="M${gcx - gr},${gcy} A${gr},${gr} 0 0,1 ${gcx + gr},${gcy}" fill="none" stroke="${T.empty}" stroke-width="16" stroke-linecap="round"/>` +
    `<path class="gArc" d="M${gcx - gr},${gcy} A${gr},${gr} 0 0,1 ${gcx + gr},${gcy}" fill="none" stroke="${T.accentBright}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${gLen.toFixed(1)} ${semiCirc.toFixed(1)}"/>`;

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes rPulse{0%,100%{opacity:1;}50%{opacity:0.80;}}
    @keyframes radarSweep{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}
    .rPoly{animation:rPulse 5s ease-in-out infinite;}
    .gArc{animation:rPulse 4.5s ease-in-out infinite;}
    .rBeam{transform-origin:${rcx}px ${rcy}px;animation:radarSweep 8s linear infinite;}
  `;
  const sweepWedge =
    `<path class="rBeam" d="M${rcx},${rcy} L${rcx},${rcy - maxR} A${maxR},${maxR} 0 0,1 ${(rcx + maxR * 0.65).toFixed(1)},${(rcy - maxR * 0.76).toFixed(1)} Z" fill="${T.accentBright}" opacity="0.14"/>`;
  const body = `
    <rect x="1" y="1" width="1278" height="282" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="42" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">ENGINEERING RADAR</text>
    <text x="488" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">PLATFORM MIX</text>
    <text x="908" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">CADENCE GAUGE</text>
    <line x1="42" y1="56" x2="1238" y2="56" stroke="${T.border}"/>

    ${rings}${spokes}
    ${sweepWedge}
    <polygon class="rPoly" points="${dataPoly}" fill="${T.accent}" fill-opacity="0.22" stroke="${T.accentBright}" stroke-width="2"/>
    ${dots}

    <line x1="458" y1="76" x2="458" y2="254" stroke="${T.border}"/>
    ${barSvg}

    <line x1="876" y1="76" x2="876" y2="254" stroke="${T.border}"/>
    ${gaugeArc}
    <text x="${gcx}" y="${gcy - 18}" text-anchor="middle" font-size="36" font-weight="700" fill="${T.text}">${metrics.activeDays}</text>
    <text x="${gcx}" y="${gcy + 2}" text-anchor="middle" font-size="11" fill="${T.muted}">ACTIVE DAYS</text>
    <text x="${gcx}" y="${gcy + 38}" text-anchor="middle" font-size="11.5" fill="${T.text}">Peak: <tspan fill="${T.accentBright}" font-weight="700">${metrics.peakDay.count}</tspan>  ·  Best: <tspan fill="${T.accentBright}" font-weight="700">${ghData.calendar.longestStreak.length}d</tspan></text>
  `;
  return wrapSvg(1280, 284, body, styles, `Engineering radar and gauge (${mode})`);
}

// ── Card 7: Streak Heatmap (1280 x 296 w/ month & weekday axes + legend) ─────
async function renderStreak(mode) {
  const T = THEMES[mode];
  const cal = ghData.calendar;
  const days = cal.days;
  const ls = cal.longestStreak;
  const cs = cal.currentStreak;
  const usedText = `CONTRIBUTION STREAK LESS MORE TOTAL (12 MO) CURRENT LONGEST days Mon Wed Fri ${MONTH_NAMES.join(" ")} ${cal.total} ${cs.length} ${ls.length} ${cs.start ?? ""} ${cs.end ?? ""} ${ls.start ?? ""} ${ls.end ?? ""}`;
  const ff = await fontFaceCSS(usedText);

  const firstDt = new Date(days[0].date + "T00:00:00Z");
  const lead = firstDt.getUTCDay();
  const padded = [...Array(lead).fill(null), ...days];
  const cell = 12.6, gap = 2.8, step = cell + gap, gx = 72, gy = 112;
  const squares = [];
  const monthLabels = [];
  const seenMonths = new Set();
  let streakIdx = 0;

  for (let i = 0; i < padded.length; i++) {
    const col = Math.floor(i / 7);
    const row = i % 7;
    if (col >= 53 || !padded[i]) continue;
    const d = padded[i];
    const dtObj = new Date(d.date + "T00:00:00Z");
    const x = gx + col * step;
    const y = gy + row * step;
    const mKey = `${dtObj.getUTCFullYear()}-${dtObj.getUTCMonth()}`;
    if (dtObj.getUTCDate() <= 7 && !seenMonths.has(mKey) && col < 51) {
      seenMonths.add(mKey);
      monthLabels.push(
        `<text x="${x.toFixed(1)}" y="${gy - 12}" font-size="10.5" fill="${T.muted}">${MONTH_NAMES[dtObj.getUTCMonth()]}</text>`
      );
    }
    const inLongest = ls.start && ls.end && d.date >= ls.start && d.date <= ls.end;
    if (inLongest) {
      squares.push(
        `<rect class="stk" style="animation-delay:${(streakIdx * 0.14).toFixed(2)}s" ` +
        `x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.8" fill="${T.accentBright}" stroke="${T.text}" stroke-width="1"/>`
      );
      streakIdx++;
    } else {
      squares.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.8" fill="${T.scale[Math.min(4, d.level)]}"/>`
      );
    }
  }

  const dayLabels = [
    [1, "Mon"],
    [3, "Wed"],
    [5, "Fri"],
  ]
    .map(
      ([r, lbl]) =>
        `<text x="62" y="${(gy + r * step + 9.8).toFixed(1)}" text-anchor="end" font-size="10" fill="${T.muted}">${lbl}</text>`
    )
    .join("");

  const legend =
    `<text x="72" y="252" font-size="10" fill="${T.muted}">LESS</text>` +
    T.scale.map((c, i) => `<rect x="${108 + i * 16}" y="242" width="12" height="12" rx="2.6" fill="${c}"/>`).join("") +
    `<text x="194" y="252" font-size="10" fill="${T.muted}">MORE</text>`;

  const csDates = cs.start ? `${cs.start} → ${cs.end}` : "no active streak";
  const lsDates = ls.start ? `${ls.start} → ${ls.end}` : "—";
  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes stkPulse{0%,60%,90%,100%{opacity:1;}76%{opacity:0.3;}}
    .stk{animation:stkPulse 11s ease-in-out infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="1278" height="294" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="42" y="44" font-size="14" font-weight="700" fill="${T.accentBright}">CONTRIBUTION STREAK</text>
    <text x="1238" y="44" text-anchor="end" font-size="12.5" fill="${T.muted}">${esc(days[0].date)} → ${esc(days[days.length - 1].date)}</text>
    <line x1="42" y1="60" x2="1238" y2="60" stroke="${T.border}"/>
    ${monthLabels.join("")}
    ${dayLabels}
    ${squares.join("")}
    ${legend}
    <line x1="912" y1="80" x2="912" y2="262" stroke="${T.border}"/>

    <text x="944" y="106" font-size="12" fill="${T.muted}">TOTAL (12 MO)</text>
    <text x="944" y="142" font-size="36" font-weight="700" fill="${T.accentBright}">${cal.total}</text>

    <line x1="944" y1="160" x2="1236" y2="160" stroke="${T.border}"/>
    <text x="944" y="186" font-size="12" fill="${T.muted}">CURRENT STREAK</text>
    <text x="1236" y="186" text-anchor="end" font-size="17" font-weight="700" fill="${T.text}">${cs.length} days</text>
    <text x="944" y="204" font-size="11" fill="${T.muted}">${esc(csDates)}</text>

    <line x1="944" y1="218" x2="1236" y2="218" stroke="${T.border}"/>
    <text x="944" y="244" font-size="12" fill="${T.muted}">LONGEST STREAK</text>
    <text x="1236" y="244" text-anchor="end" font-size="17" font-weight="700" fill="${T.accentBright}">${ls.length} days</text>
    <text x="944" y="262" font-size="11" fill="${T.muted}">${esc(lsDates)}</text>
  `;
  return wrapSvg(1280, 296, body, styles, `Contribution streak (${mode})`);
}

// ── Card 8: Projects heading + 4 half-width cards ────────────────────────────
async function renderProjectsHeading(mode) {
  const T = THEMES[mode];
  const ff = await fontFaceCSS("SELECTED PROJECTS 4 featured repos ↗");
  const body = `
    <rect x="1" y="1" width="1278" height="62" rx="14" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="36" y="38" font-size="14" font-weight="700" fill="${T.accentBright}">SELECTED PROJECTS</text>
    <text x="1244" y="38" text-anchor="end" font-size="12.5" fill="${T.muted}">4 featured repos ↗</text>
  `;
  return wrapSvg(1280, 64, body, `${ff}\ntext{font-family:"JBM",monospace;}`, `Projects heading (${mode})`);
}

async function renderProjectCard(proj, mode) {
  const T = THEMES[mode];
  const langMap = mode === "dark" ? LANG_COLORS_DARK : LANG_COLORS_LIGHT;
  const usedText = `${proj.name} ${proj.description} ${proj.language} ${proj.tags.join(" ")} ↗`;
  const ff = await fontFaceCSS(usedText);
  const dot = langMap[proj.language] || T.accentBright;

  const words = proj.description.split(" ");
  let l1 = "", l2 = "", onLine1 = true;
  for (const w of words) {
    if (onLine1 && (l1 + " " + w).trim().length <= 50) {
      l1 = (l1 + " " + w).trim();
    } else {
      onLine1 = false;
      l2 = (l2 + " " + w).trim();
    }
  }

  let tx = 34;
  const tagSvg = proj.tags
    .map((tg) => {
      const tw = tg.length * 7.6 + 22;
      const out =
        `<rect x="${tx}" y="138" width="${tw.toFixed(0)}" height="24" rx="6" fill="${T.badgeBg}" stroke="${T.border}"/>` +
        `<text x="${(tx + tw / 2).toFixed(1)}" y="154" text-anchor="middle" font-size="11" fill="${T.muted}">${esc(tg)}</text>`;
      tx += tw + 8;
      return out;
    })
    .join("");

  const body = `
    <rect x="1" y="1" width="628" height="186" rx="16" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <rect x="34" y="1" width="52" height="4" rx="2" fill="${dot}"/>
    <text x="34" y="48" font-size="21" font-weight="700" fill="${T.text}">${esc(proj.name)}</text>
    <text x="596" y="48" text-anchor="end" font-size="18" fill="${T.accentBright}">↗</text>
    <text x="34" y="84" font-size="13.5" fill="${T.muted}">${esc(l1)}</text>
    <text x="34" y="106" font-size="13.5" fill="${T.muted}">${esc(l2)}</text>
    ${tagSvg}
    <circle cx="496" cy="150" r="5" fill="${dot}"/>
    <text x="510" y="154" font-size="12.5" fill="${T.text}">${esc(proj.language)}</text>
  `;
  return wrapSvg(630, 188, body, `${ff}\ntext{font-family:"JBM",monospace;}`, `${proj.name} (${mode})`);
}

// ── Card 9: 3 balanced Link buttons (NO redundant GitHub link!) ──────────────
async function renderLinkCard(link, mode) {
  const T = THEMES[mode];
  const ff = await fontFaceCSS(link.label + " ↗");
  const info = getIconInfo(link.slug);
  const brandHex = (mode === "dark" ? link.darkHex : link.lightHex) || (info ? `#${info.hex}` : T.accentBright);
  const iconSvg = info
    ? `<g transform="translate(36, 25) scale(1.0)"><path d="${info.path}" fill="${brandHex}"/></g>`
    : "";
  const body = `
    <rect x="1" y="1" width="408" height="72" rx="14" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <rect x="36" y="1" width="42" height="3" rx="1.5" fill="${brandHex}" opacity="0.85"/>
    ${iconSvg}
    <text x="76" y="43" font-size="16" font-weight="700" fill="${T.text}">${esc(link.label)}</text>
    <text x="378" y="43" text-anchor="end" font-size="15" fill="${T.accentBright}">↗</text>
  `;
  return wrapSvg(410, 74, body, `${ff}\ntext{font-family:"JBM",monospace;}`, `${link.label} link (${mode})`);
}

// ── Card 10: Footer ("git push origin main" -> squares fill -> up-to-date) ───
async function renderFooter(mode) {
  const T = THEMES[mode];
  const ff = await fontFaceCSS("$ git push origin main Everything up-to-date");
  const squares = [];
  for (let i = 0; i < 29; i++) {
    const x = 356 + i * 21;
    const lvl = Math.min(4, Math.max(1, Math.ceil(((i + 1) / 29) * 4)));
    squares.push(
      `<rect x="${x}" y="35" width="14" height="16" rx="3" fill="${T.empty}"/>` +
      `<rect class="pb" style="animation-delay:${(i * 0.045).toFixed(2)}s" x="${x}" y="35" width="14" height="16" rx="3" fill="${T.scale[lvl]}"/>`
    );
  }
  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes pbLoop{0%,72%,92%,100%{opacity:1;}82%{opacity:0.06;}}
    .pb{animation:pbLoop 11s ease-in-out infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="1278" height="84" rx="16" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="42" y="48" font-size="15" font-weight="700" fill="${T.accentBright}">$ git push origin main</text>
    ${squares.join("")}
    <text x="1238" y="48" text-anchor="end" font-size="14" font-weight="700" fill="${T.text}">Everything up-to-date</text>
  `;
  return wrapSvg(1280, 86, body, styles, `Footer (${mode})`);
}

function picture(name, width, alt) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" /><img src="./profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}" /></picture>`;
}

// ── Clean stale link-3 files & render all light & dark SVGs ──────────────────
await fs.mkdir(cardsDir, { recursive: true });
for (const stale of ["link-3-dark.svg", "link-3-light.svg"]) {
  await fs.rm(path.join(cardsDir, stale), { force: true });
}

for (const mode of ["light", "dark"]) {
  await fs.writeFile(path.join(cardsDir, `header-${mode}.svg`), await renderHeader(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `about-${mode}.svg`), await renderAbout(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `stack-${mode}.svg`), await renderStack(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `stats-${mode}.svg`), await renderStats(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `languages-${mode}.svg`), await renderLanguages(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `radar-${mode}.svg`), await renderRadar(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `streak-${mode}.svg`), await renderStreak(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `projects-heading-${mode}.svg`), await renderProjectsHeading(mode), "utf8");
  for (let i = 0; i < config.projects.length; i++) {
    await fs.writeFile(
      path.join(cardsDir, `project-${i}-${mode}.svg`),
      await renderProjectCard(config.projects[i], mode),
      "utf8"
    );
  }
  for (let i = 0; i < config.links.length; i++) {
    await fs.writeFile(
      path.join(cardsDir, `link-${i}-${mode}.svg`),
      await renderLinkCard(config.links[i], mode),
      "utf8"
    );
  }
  await fs.writeFile(path.join(cardsDir, `footer-${mode}.svg`), await renderFooter(mode), "utf8");
}

const readme = `<!-- Electric Cobalt & Glacier Blue bklit-ui inspired profile cards rendered by profile/render.mjs
     and auto-refreshed daily by .github/workflows/profile-cards.yml (GitHub Actions).
     Edit only profile/config.json to customize text, stack, projects, or links. -->
<div align="center">
<a href="https://raj1952.github.io/Raj1952/">${picture("header", "100%", `${config.fullName} — ${config.role}`)}</a><br/>
<a href="https://www.linkedin.com/in/rajvardhanjagtap/">${picture("about", "100%", "About me as a git log --graph")}</a><br/>
<a href="https://github.com/Raj1952?tab=repositories">${picture("stack", "100%", "Tech stack tiles with original brand logos")}</a><br/>
<a href="https://github.com/Raj1952?tab=overview">${picture("stats", "49%", "Activity area chart and GitHub KPIs")}</a> &nbsp; <a href="https://github.com/Raj1952?tab=repositories">${picture("languages", "49%", "Language donut ring chart")}</a><br/>
<a href="https://raj1952.github.io/Raj1952/">${picture("radar", "100%", "Engineering radar, platform mix, and cadence gauge")}</a><br/>
<a href="https://github.com/Raj1952?tab=overview">${picture("streak", "100%", "Full-year contribution streak heatmap")}</a><br/>
<a href="https://github.com/Raj1952?tab=repositories">${picture("projects-heading", "100%", "Selected projects")}</a><br/>
<a href="${config.projects[0].url}">${picture("project-0", "49%", config.projects[0].name)}</a> &nbsp; <a href="${config.projects[1].url}">${picture("project-1", "49%", config.projects[1].name)}</a><br/>
<a href="${config.projects[2].url}">${picture("project-2", "49%", config.projects[2].name)}</a> &nbsp; <a href="${config.projects[3].url}">${picture("project-3", "49%", config.projects[3].name)}</a><br/>
<a href="${config.links[0].url}">${picture("link-0", "32%", config.links[0].label)}</a> &nbsp; <a href="${config.links[1].url}">${picture("link-1", "32%", config.links[1].label)}</a> &nbsp; <a href="${config.links[2].url}">${picture("link-2", "32%", config.links[2].label)}</a><br/>
<a href="https://github.com/Raj1952/Raj1952/commits/main">${picture("footer", "100%", "git push origin main — Everything up-to-date")}</a>
</div>

<details>
<summary><b>Explore More Repositories</b></summary>

| Project | Stack | Summary |
| :--- | :--- | :--- |
| [CareCircle-Android](https://github.com/Raj1952/CareCircle-Android) | Kotlin · Compose | Native Android companion to CareCircle-iOS |
| [WorldCup26](https://github.com/Raj1952/WorldCup26) | Python · XGBoost | Calibrated World Cup 2026 forecasting updated daily |
| [XCropStress](https://github.com/Raj1952/XCropStress) | Python · SHAP | Explainable AI multi-class crop stress detection |
| [rag-fastapi-ollama](https://github.com/Raj1952/rag-fastapi-ollama) | FastAPI · ChromaDB | Multi-user RAG system with metadata profile filtering |
| [intelligent-candidate-discovery](https://github.com/Raj1952/intelligent-candidate-discovery) | Python · NLP | Offline semantic candidate ranking engine |
| [Modern-Loan-Prediction](https://github.com/Raj1952/Modern-Loan-Prediction) | Python · ML | Loan approval prediction pipeline |

</details>

<details>
<summary><b>Education, Certifications &amp; Languages</b></summary>

- **Education:** Final Year B.Tech CSE — Rajarambapu Institute of Technology, India
- **Certification:** AWS Academy Graduate (Cloud Computing)
- **Interests:** Machine Learning, Cybercrime Intelligence, GenAI, Native Mobile Engineering
- **Languages:** English · Marathi · Hindi · Japanese (JLPT N5/N4 in progress)

</details>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme, "utf8");
const files = await fs.readdir(cardsDir);
console.log(`Rendered ${files.length} bklit-ui inspired SVGs (light + dark) + README.md [source=${ghData.source}]`);
