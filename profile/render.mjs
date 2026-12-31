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

// ── Palettes: Electric Cobalt & Glacier Blue (zero yellow) ───────────────────
const THEMES = {
  light: {
    card: "#F5F8FD",
    border: "#D5E0F0",
    tile: "#ECF2FA",
    text: "#0B1628",
    muted: "#50627B",
    empty: "#E3ECF7",
    accent: "#1D4ED8",
    accentBright: "#0284C7",
    scale: ["#E3ECF7", "#B8D7FE", "#60A5FA", "#2563EB", "#1E3A8A"],
    // 8-shade positive portrait ramp (deep obsidian hair -> luminous ice highlight)
    portrait: ["#081120", "#112544", "#183B6E", "#1F58A6", "#2E7DD6", "#58A6F8", "#9CCBFF", "#E0F0FF"],
    badgeBg: "#E6EEF9",
  },
  dark: {
    card: "#090D16",
    border: "#1A253A",
    tile: "#0E1523",
    text: "#F1F5F9",
    muted: "#8BA0BC",
    empty: "#121B2D",
    accent: "#3B9EFF",
    accentBright: "#7DD3FC",
    scale: ["#121B2D", "#15365B", "#1C62B5", "#3B9EFF", "#7DD3FC"],
    // 8-shade portrait ramp (deep navy hair -> crisp glacier highlight)
    portrait: ["#13223A", "#1C3558", "#224B7D", "#2865AC", "#3885DB", "#60AEFA", "#9AD0FF", "#E6F4FF"],
    badgeBg: "#131D30",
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

// Crisp ASCII density ramp mapped across 8 luminance bands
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
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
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

// ── Load data (real GitHub JSON or honest Sample data fallback) ──────────────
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

// ── Tight, ultra-crisp 44x44 ASCII + square portrait grid ────────────────────
const P_SIZE = 44;
async function loadPortraitGrid() {
  const avatarPath = path.join(__dirname, "avatar.jpg");
  const meta = await sharp(avatarPath).metadata();
  // Tighter crop focused cleanly on hairline -> eyes -> mustache -> chin -> collar
  const cropW = Math.round(meta.width * 0.34);
  const cropH = Math.round(meta.height * 0.42);
  const left = Math.round(meta.width * 0.31);
  const top = Math.round(meta.height * 0.045);

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: cropW, height: cropH })
    .sharpen({ sigma: 1.4, m1: 1.2, m2: 0.6 })
    .modulate({ brightness: 1.06, saturation: 1.0 })
    .linear(1.22, -16) // crisp facial contour contrast!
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
        row.push(-1); // studio black -> subtle empty grid cell
      } else {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Slight gamma lift brings out eye/brow/mustache detail clearly
        const norm = Math.min(1, Math.pow(Math.max(0, lum / 255), 0.88));
        row.push(Math.min(7, Math.max(0, Math.floor(norm * 8))));
      }
    }
    levels.push(row);
  }
  return levels;
}

const portraitGrid = await loadPortraitGrid();

// ── Card 1: Header (1280 x 420) — True ASCII + square hybrid portrait ────────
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
        // Text color subtly contrasts against the cell fill for crisp tactile ASCII relief!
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

  // Right: 5x7 pixel name on contribution-square grid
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
    @keyframes popLoop{
      0%{opacity:1;transform:scale(1);}
      74%{opacity:1;transform:scale(1);}
      84%{opacity:0.12;transform:scale(0.68);}
      92%{opacity:1;transform:scale(1.03);}
      100%{opacity:1;transform:scale(1);}
    }
    @keyframes nameLoop{
      0%{opacity:1;fill:${T.accentBright};}
      50%{opacity:1;fill:${T.accent};}
      72%{opacity:1;fill:${T.accentBright};}
      83%{opacity:0.06;}
      91%{opacity:1;fill:${T.accentBright};}
      100%{opacity:1;fill:${T.accentBright};}
    }
    @keyframes sweep{
      0%{transform:translateX(-220px);opacity:0;}
      22%{opacity:0.38;}
      46%{opacity:0.38;}
      66%{transform:translateX(940px);opacity:0;}
      100%{transform:translateX(940px);opacity:0;}
    }
    @keyframes scanY{
      0%{transform:translateY(-10px);opacity:0;}
      15%{opacity:0.32;}
      85%{opacity:0.32;}
      100%{transform:translateY(356px);opacity:0;}
    }
    @keyframes beamMove{
      from{stroke-dashoffset:3400;}
      to{stroke-dashoffset:0;}
    }
    .fb{transform-box:fill-box;transform-origin:center;}
    ${bucketCSS}
    ${nameCSS}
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
    @keyframes drawLine{
      0%{stroke-dashoffset:0;}
      76%{stroke-dashoffset:0;}
      85%{stroke-dashoffset:150;}
      94%{stroke-dashoffset:0;}
      100%{stroke-dashoffset:0;}
    }
    @keyframes commitLoop{
      0%{opacity:1;transform:translateX(0);}
      76%{opacity:1;transform:translateX(0);}
      84%{opacity:0;transform:translateX(-10px);}
      93%{opacity:1;transform:translateX(0);}
      100%{opacity:1;transform:translateX(0);}
    }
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

// ── Card 3: Tech Stack (8 x 2 flipping tiles with ORIGINAL brand logos!) ─────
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
    @keyframes flipLoop{
      0%{opacity:1;transform:scaleX(1);}
      76%{opacity:1;transform:scaleX(1);}
      84%{opacity:0.1;transform:scaleX(0.08);}
      92%{opacity:1;transform:scaleX(1);}
      100%{opacity:1;transform:scaleX(1);}
    }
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

// ── Card 4: Stats (half width 630 x 330, stacked log-scale block towers) ─────
async function renderStats(mode) {
  const T = THEMES[mode];
  const s = ghData.stats;
  const items = [
    { label: "Commits", val: s.commits },
    { label: "PRs", val: s.prs },
    { label: "Issues", val: s.issues },
    { label: "Stars", val: s.stars },
    { label: "Repos", val: s.repos },
  ];
  const sampleNote = isSample ? "Sample data" : `source: ${ghData.source}`;
  const usedText = "STATS " + sampleNote + " " + items.map((i) => `${i.label} ${i.val}`).join(" ");
  const ff = await fontFaceCSS(usedText);

  const maxLog = Math.max(...items.map((i) => Math.log10(i.val + 1)), 1);
  const maxBlocks = 10;
  const cols = [];
  items.forEach((it, idx) => {
    const cx = 64 + idx * 112;
    const nBlocks = it.val === 0 ? 1 : Math.max(2, Math.round((Math.log10(it.val + 1) / maxLog) * maxBlocks));
    for (let b = 0; b < nBlocks; b++) {
      const by = 266 - b * 17;
      const lvl = Math.min(4, Math.max(1, Math.ceil(((b + 1) / maxBlocks) * 4)));
      cols.push(
        `<rect class="blk" style="animation-delay:${(idx * 0.08 + b * 0.04).toFixed(2)}s" ` +
        `x="${cx - 28}" y="${by}" width="56" height="12" rx="3" fill="${it.val === 0 ? T.empty : T.scale[lvl]}"/>`
      );
    }
    const topY = 266 - (nBlocks - 1) * 17 - 12;
    cols.push(
      `<text x="${cx}" y="${topY}" text-anchor="middle" font-size="18" font-weight="700" fill="${T.text}">${it.val}</text>`
    );
    cols.push(
      `<text x="${cx}" y="302" text-anchor="middle" font-size="12.5" fill="${T.muted}">${esc(it.label)}</text>`
    );
  });

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes dropLoop{
      0%{opacity:1;transform:translateY(0);}
      76%{opacity:1;transform:translateY(0);}
      84%{opacity:0;transform:translateY(-24px);}
      92%{opacity:1;transform:translateY(0);}
      100%{opacity:1;transform:translateY(0);}
    }
    .blk{animation:dropLoop 13s cubic-bezier(0.22,1,0.36,1) infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="628" height="328" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="34" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">STATS</text>
    <text x="596" y="42" text-anchor="end" font-size="12" fill="${T.muted}">${esc(sampleNote)}</text>
    <line x1="34" y1="56" x2="596" y2="56" stroke="${T.border}"/>
    ${cols.join("")}
  `;
  return wrapSvg(630, 330, body, styles, `GitHub stats (${mode})`);
}

// ── Card 5: Languages (half width 630 x 330, 10x10 waffle w/ brand colors) ───
async function renderLanguages(mode) {
  const T = THEMES[mode];
  const langMap = mode === "dark" ? LANG_COLORS_DARK : LANG_COLORS_LIGHT;
  const raw = ghData.languages.slice(0, 5);
  const totalBytes = raw.reduce((a, b) => a + b.size, 0) || 1;
  let remaining = 100;
  const langs = raw.map((l, i) => {
    const pct = i === raw.length - 1 ? remaining : Math.round((l.size / totalBytes) * 100);
    remaining -= pct;
    return { name: l.name, pct: Math.max(0, pct), color: langMap[l.name] || T.scale[Math.max(1, 4 - i)] };
  });
  const usedText = "LANGUAGES 1 square = 1% " + langs.map((l) => `${l.name} ${l.pct}%`).join(" ");
  const ff = await fontFaceCSS(usedText);

  const cells = [];
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const x = 36 + col * 23;
    const y = 78 + row * 23;
    let acc = 0, fill = T.empty;
    for (const l of langs) {
      acc += l.pct;
      if (i < acc) { fill = l.color; break; }
    }
    cells.push(
      `<rect class="wf" style="animation-delay:${(i * 0.012).toFixed(3)}s" ` +
      `x="${x}" y="${y}" width="19" height="19" rx="3.5" fill="${fill}"/>`
    );
  }

  const legend = langs
    .map((l, i) => {
      const ly = 98 + i * 38;
      return (
        `<rect x="298" y="${ly - 11}" width="14" height="14" rx="3" fill="${l.color}"/>` +
        `<text x="322" y="${ly}" font-size="14" font-weight="400" fill="${T.text}">${esc(l.name)}</text>` +
        `<text x="594" y="${ly}" text-anchor="end" font-size="14" font-weight="700" fill="${T.accentBright}">${l.pct}%</text>`
      );
    })
    .join("");

  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes wfLoop{
      0%{opacity:1;transform:scale(1);}
      76%{opacity:1;transform:scale(1);}
      85%{opacity:0.08;transform:scale(0.5);}
      93%{opacity:1;transform:scale(1);}
      100%{opacity:1;transform:scale(1);}
    }
    .wf{transform-box:fill-box;transform-origin:center;animation:wfLoop 13s ease-in-out infinite;}
  `;
  const body = `
    <rect x="1" y="1" width="628" height="328" rx="18" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    <text x="34" y="42" font-size="14" font-weight="700" fill="${T.accentBright}">LANGUAGES</text>
    <text x="596" y="42" text-anchor="end" font-size="12" fill="${T.muted}">1 square = 1%</text>
    <line x1="34" y1="56" x2="596" y2="56" stroke="${T.border}"/>
    ${cells.join("")}
    ${legend}
  `;
  return wrapSvg(630, 330, body, styles, `Top languages (${mode})`);
}

// ── Card 6: Streak (1280 x 296, full heatmap w/ month & weekday labels!) ─────
async function renderStreak(mode) {
  const T = THEMES[mode];
  const cal = ghData.calendar;
  const days = cal.days;
  const ls = cal.longestStreak;
  const cs = cal.currentStreak;
  const usedText = `CONTRIBUTION STREAK TOTAL (12 MO) CURRENT LONGEST days Mon Wed Fri ${MONTH_NAMES.join(" ")} ${cal.total} ${cs.length} ${ls.length} ${cs.start ?? ""} ${cs.end ?? ""} ${ls.start ?? ""} ${ls.end ?? ""}`;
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

  const csDates = cs.start ? `${cs.start} → ${cs.end}` : "no active streak";
  const lsDates = ls.start ? `${ls.start} → ${ls.end}` : "—";
  const styles = `
    ${ff}
    text{font-family:"JBM",monospace;}
    @keyframes stkPulse{
      0%{opacity:1;}
      60%{opacity:1;}
      76%{opacity:0.3;}
      90%{opacity:1;}
      100%{opacity:1;}
    }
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

// ── Card 7: Projects heading + 4 half-width cards ────────────────────────────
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

  // Strict word-order 2-line wrap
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

  const styles = `${ff}\ntext{font-family:"JBM",monospace;}`;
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
  return wrapSvg(630, 188, body, styles, `${proj.name} (${mode})`);
}

// ── Card 8: Link buttons (4 quarter-width, ORIGINAL brand logos!) ────────────
async function renderLinkCard(link, mode) {
  const T = THEMES[mode];
  const ff = await fontFaceCSS(link.label + " ↗");
  const info = getIconInfo(link.slug);
  const brandHex = (mode === "dark" ? link.darkHex : link.lightHex) || (info ? `#${info.hex}` : T.accentBright);
  const iconSvg = info
    ? `<g transform="translate(28, 25) scale(1.0)"><path d="${info.path}" fill="${brandHex}"/></g>`
    : "";
  const body = `
    <rect x="1" y="1" width="303" height="72" rx="14" fill="${T.card}" stroke="${T.border}" stroke-width="2"/>
    ${iconSvg}
    <text x="68" y="43" font-size="16" font-weight="700" fill="${T.text}">${esc(link.label)}</text>
    <text x="278" y="43" text-anchor="end" font-size="15" fill="${T.accentBright}">↗</text>
  `;
  return wrapSvg(305, 74, body, `${ff}\ntext{font-family:"JBM",monospace;}`, `${link.label} link (${mode})`);
}

// ── Card 9: Footer ("git push origin main" -> squares fill -> up-to-date) ────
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
    @keyframes pbLoop{
      0%{opacity:1;}
      72%{opacity:1;}
      82%{opacity:0.06;}
      92%{opacity:1;}
      100%{opacity:1;}
    }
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

// ── Render all light & dark SVGs ─────────────────────────────────────────────
await fs.mkdir(cardsDir, { recursive: true });
for (const mode of ["light", "dark"]) {
  await fs.writeFile(path.join(cardsDir, `header-${mode}.svg`), await renderHeader(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `about-${mode}.svg`), await renderAbout(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `stack-${mode}.svg`), await renderStack(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `stats-${mode}.svg`), await renderStats(mode), "utf8");
  await fs.writeFile(path.join(cardsDir, `languages-${mode}.svg`), await renderLanguages(mode), "utf8");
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

const readme = `<!-- Electric Cobalt & Glacier Blue square-grid profile cards rendered by profile/render.mjs
     and auto-refreshed daily by .github/workflows/profile-cards.yml (GitHub Actions).
     Edit only profile/config.json to customize text, stack, projects, or links. -->
<div align="center">
${picture("header", "100%", `${config.fullName} — ${config.role}`)}<br/>
${picture("about", "100%", "About me as a git log --graph")}<br/>
${picture("stack", "100%", "Tech stack tiles with original brand logos")}<br/>
${picture("stats", "49%", "GitHub stats towers")} &nbsp; ${picture("languages", "49%", "Language waffle grid")}<br/>
${picture("streak", "100%", "Full-year contribution streak heatmap")}<br/>
${picture("projects-heading", "100%", "Selected projects")}<br/>
<a href="${config.projects[0].url}">${picture("project-0", "49%", config.projects[0].name)}</a> &nbsp; <a href="${config.projects[1].url}">${picture("project-1", "49%", config.projects[1].name)}</a><br/>
<a href="${config.projects[2].url}">${picture("project-2", "49%", config.projects[2].name)}</a> &nbsp; <a href="${config.projects[3].url}">${picture("project-3", "49%", config.projects[3].name)}</a><br/>
<a href="${config.links[0].url}">${picture("link-0", "23.5%", config.links[0].label)}</a> &nbsp; <a href="${config.links[1].url}">${picture("link-1", "23.5%", config.links[1].label)}</a> &nbsp; <a href="${config.links[2].url}">${picture("link-2", "23.5%", config.links[2].label)}</a> &nbsp; <a href="${config.links[3].url}">${picture("link-3", "23.5%", config.links[3].label)}</a><br/>
${picture("footer", "100%", "git push origin main — Everything up-to-date")}
</div>

<p align="center">
  <sub>Interactive hover bonus: <a href="https://raj1952.github.io/Raj1952/">Open Magnetic ASCII Particle Lab ↗</a></sub>
</p>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme, "utf8");
const files = await fs.readdir(cardsDir);
console.log(`Rendered ${files.length} Glacier Cobalt SVGs (light + dark) + README.md [source=${ghData.source}]`);
