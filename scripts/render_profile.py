#!/usr/bin/env python3
"""Render Marigold & Carbon editorial SVG profile cards (pure Python stdlib).

Design language:
- Disciplined palette sampled directly from Raj's studio portrait:
  Void Carbon (#050507), Surface (#0B0C10), Hairline (#1F232E),
  Ivory (#F8F7F4), Marigold Saffron (#F5A623 / #FCC729).
- Pure GitHub-safe SVG/CSS motion: traveling Border Beam, rotating lens-aperture
  rings, volumetric marigold breathing spotlight, seamless marquee ticker,
  and film-strip shimmer sweeps — zero JS required, zero external badge servers.
"""
from __future__ import annotations

import base64
import datetime as dt
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "github_data.json"
PORTRAIT_PATH = ROOT / "data" / "portrait_cutout.png"
ASCII_GRID_PATH = ROOT / "data" / "ascii_color_grid.json"
CARDS_DIR = ROOT / "cards"

# ── Palette: Marigold & Carbon (eyedropped from Raj's portrait) ──────────────
VOID = "#050507"
BG = "#0A0B0F"
SURFACE = "#0F1117"
HAIRLINE = "#1F232E"
HAIRLINE_HI = "#2E3444"
IVORY = "#F8F7F4"
ASH = "#A1A7B5"
MUTED = "#687082"
DIM = "#434957"
SAFFRON = "#F5A623"
MARIGOLD = "#FCC729"
AMBER_DEEP = "#B47109"
LIVE = "#34D399"

HEAT_COLORS = ["#12141B", "#3A2609", "#74490B", "#B8740D", "#FCC729"]

REPO_META = {
    "CareCircle-iOS": (
        "FLAGSHIP · HEALTH",
        "Award-winning elderly care app connecting",
        "seniors & families. SwiftUI + Firebase.",
        True,
    ),
    "CareCircle-Android": (
        "FLAGSHIP · ANDROID",
        "Native Android companion built with",
        "Jetpack Compose, Material 3 & calm UX.",
        True,
    ),
    "WorldCup26": (
        "ML · FORECASTING",
        "Calibrated match forecasting using XGBoost,",
        "RPS & Streamlit — auto-updated daily.",
        False,
    ),
    "Locality": (
        "SPATIAL · ML",
        "Mumbai business viability across 137",
        "localities via OpenStreetMap & Streamlit.",
        False,
    ),
    "XCropStress": (
        "EXPLAINABLE AI",
        "Random Forest + SHAP pipeline for early",
        "multi-class drought & heat crop stress.",
        False,
    ),
    "slipvault": (
        "INTERACTIVE · WEB",
        "Zero-gravity platformer engineered with",
        "crisp movement physics in TypeScript.",
        False,
    ),
}

MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONO = "ui-monospace, 'SFMono-Regular', 'Cascadia Code', 'JetBrains Mono', Menlo, Consolas, monospace"
SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"


def esc(text: object) -> str:
    return html.escape(str(text), quote=True)


def svg_wrap(w: int, h: int, body: str, styles: str = "", title: str = "") -> str:
    t = f"<title>{esc(title)}</title>" if title else ""
    st = f"<style>{styles}</style>" if styles else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">{t}{st}{body}</svg>\n'
    )


def corner_ticks(x: float, y: float, w: float, h: float, s: float = 9, col: str = SAFFRON, op: float = 0.7) -> str:
    x2, y2 = x + w, y + h
    return (
        f'<path d="M{x},{y+s} L{x},{y} L{x+s},{y} '
        f'M{x2-s},{y} L{x2},{y} L{x2},{y+s} '
        f'M{x2},{y2-s} L{x2},{y2} L{x2-s},{y2} '
        f'M{x+s},{y2} L{x},{y2} L{x},{y2-s}" '
        f'fill="none" stroke="{col}" stroke-width="1.2" opacity="{op}"/>'
    )


def aperture_ticks(cx: float, cy: float, r_in: float, r_out: float, count: int = 48) -> str:
    import math

    lines = []
    for i in range(count):
        ang = math.radians(i * (360.0 / count))
        major = (i % 6 == 0)
        r1 = r_in if major else r_in + 4
        r2 = r_out if major else r_out - 2
        x1 = cx + r1 * math.cos(ang)
        y1 = cy + r1 * math.sin(ang)
        x2 = cx + r2 * math.cos(ang)
        y2 = cy + r2 * math.sin(ang)
        sw = 1.4 if major else 0.75
        op = 0.55 if major else 0.22
        col = MARIGOLD if major else ASH
        lines.append(
            f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
            f'stroke="{col}" stroke-width="{sw}" opacity="{op}"/>'
        )
    return "".join(lines)


def render_ascii_particles(grid: dict, x0: float, y0: float, cell_w: float, cell_h: float) -> tuple[str, str]:
    """Partition ASCII glyphs into 16 interleaved particle layers so scatter looks organic (no square tiles!)."""
    import math

    layers: dict[int, list[str]] = {i: [] for i in range(16)}

    for row in grid["cells"]:
        ry = row["y"]
        py = y0 + ry * cell_h
        for x, ch, col in row["items"]:
            # Interleaved deterministic hash spreads every layer evenly across the entire portrait!
            cid = (x * 7 + ry * 13 + (x ^ ry)) % 16
            px = x0 + x * cell_w
            layers[cid].append(
                f'<text x="{px:.1f}" y="{py:.1f}" fill="{col}">{esc(ch)}</text>'
            )

    css_parts = []
    svg_parts = []
    for cid in range(16):
        if not layers[cid]:
            continue
        ang = (cid / 16.0) * math.tau + 0.35
        dist = 54 + (cid % 4) * 24
        dx = math.cos(ang) * dist
        dy = math.sin(ang) * dist
        rot = ((cid % 5) - 2) * 5
        dur = 0.90 + (cid % 4) * 0.16
        delay = (cid % 5) * 0.06
        w_dx = ((cid % 2) * 2 - 1) * 1.15
        w_dy = (((cid // 2) % 2) * 2 - 1) * 0.85
        w_dur = 4.0 + (cid % 5) * 0.55

        css_parts.append(
            f"@keyframes gather{cid} {{"
            f" 0% {{ transform: translate({dx:.1f}px,{dy:.1f}px) rotate({rot}deg); opacity: 0.35; }}"
            f" 72% {{ transform: translate({-dx*0.03:.1f}px,{-dy*0.03:.1f}px) rotate(0deg); opacity: 1; }}"
            f" 100% {{ transform: translate(0px,0px) rotate(0deg); opacity: 1; }}"
            f" }}"
            f"@keyframes mag{cid} {{"
            f" 0%, 100% {{ transform: translate(0px,0px); }}"
            f" 50% {{ transform: translate({w_dx:.1f}px,{w_dy:.1f}px); }}"
            f" }}"
            f".cl{cid} {{ transform-box: fill-box; transform-origin: center; "
            f"animation: gather{cid} {dur:.2f}s cubic-bezier(0.16,1,0.3,1) {delay:.2f}s both, "
            f"mag{cid} {w_dur:.2f}s ease-in-out {dur+delay+0.15:.2f}s infinite; }}"
        )
        svg_parts.append(f'<g class="cl{cid}">{"".join(layers[cid])}</g>')

    return "\n".join(css_parts), "".join(svg_parts)


def render_hero(data: dict) -> str:
    u = data["user"]
    c = data["contributions"]
    updated = data.get("updated_at", "")
    grid = json.loads(ASCII_GRID_PATH.read_text(encoding="utf-8"))["svg"]

    particle_css, particle_svg = render_ascii_particles(
        grid, x0=33.0, y0=66.0, cell_w=5.42, cell_h=6.88
    )

    styles = f"""
      .sans {{ font-family: {SANS}; }}
      .mono {{ font-family: {MONO}; }}
      @keyframes beamMove {{
        from {{ stroke-dashoffset: 2660; }}
        to {{ stroke-dashoffset: 0; }}
      }}
      @keyframes haloPulse {{
        0%, 100% {{ opacity: 0.72; }}
        50% {{ opacity: 1.0; }}
      }}
      @keyframes livePulse {{
        0%, 100% {{ opacity: 1; }}
        50% {{ opacity: 0.25; }}
      }}
      @keyframes lineSweep {{
        0% {{ transform: translateX(-180px); opacity: 0; }}
        25% {{ opacity: 0.9; }}
        75% {{ opacity: 0.9; }}
        100% {{ transform: translateX(600px); opacity: 0; }}
      }}
      @keyframes pillGlow {{
        0%, 100% {{ stroke-opacity: 0.5; }}
        50% {{ stroke-opacity: 1.0; }}
      }}
      .beam {{
        stroke-dasharray: 240 2420;
        animation: beamMove 9s linear infinite;
      }}
      .halo {{ animation: haloPulse 6.5s ease-in-out infinite; }}
      .live {{ animation: livePulse 2s ease-in-out infinite; }}
      .sweep {{ animation: lineSweep 5.8s cubic-bezier(0.22, 1, 0.36, 1) infinite; }}
      .pillglow {{ animation: pillGlow 2.8s ease-in-out infinite; }}
      {particle_css}
    """

    defs = f"""
      <defs>
        <pattern id="microDot" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.7" fill="#1C202B"/>
        </pattern>
        <radialGradient id="saffronHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="{MARIGOLD}" stop-opacity="0.30"/>
          <stop offset="48%" stop-color="{SAFFRON}" stop-opacity="0.11"/>
          <stop offset="100%" stop-color="{VOID}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="{MARIGOLD}" stop-opacity="0"/>
          <stop offset="45%" stop-color="{MARIGOLD}" stop-opacity="0.95"/>
          <stop offset="60%" stop-color="{IVORY}" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="{SAFFRON}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="surnameGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="{MARIGOLD}"/>
          <stop offset="52%" stop-color="{SAFFRON}"/>
          <stop offset="100%" stop-color="{IVORY}"/>
        </linearGradient>
        <linearGradient id="ruleGlint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="{MARIGOLD}" stop-opacity="0"/>
          <stop offset="50%" stop-color="{MARIGOLD}" stop-opacity="1"/>
          <stop offset="100%" stop-color="{MARIGOLD}" stop-opacity="0"/>
        </linearGradient>
        <clipPath id="heroClip">
          <rect x="1" y="1" width="958" height="388" rx="13.5"/>
        </clipPath>
        <clipPath id="ruleClip">
          <rect x="368" y="198" width="552" height="3"/>
        </clipPath>
        <clipPath id="asciiBox">
          <rect x="12" y="48" width="312" height="292" rx="8"/>
        </clipPath>
      </defs>
    """

    outer_ticks = aperture_ticks(174, 194, 134, 146, 48)
    inner_ticks = aperture_ticks(174, 194, 108, 114, 24)

    body = f"""
      {defs}
      <rect x="0.5" y="0.5" width="959" height="389" rx="14" fill="{VOID}" stroke="{HAIRLINE}"/>

      <g clip-path="url(#heroClip)">
        <rect x="336" y="0" width="624" height="390" fill="url(#microDot)" opacity="0.65"/>
        <line x1="336" y1="22" x2="336" y2="368" stroke="{HAIRLINE}"/>
        <line x1="0" y1="42" x2="960" y2="42" stroke="{HAIRLINE}" opacity="0.7"/>
        <line x1="0" y1="346" x2="960" y2="346" stroke="{HAIRLINE}" opacity="0.7"/>

        <!-- Ambient marigold volumetric spotlight behind ASCII portrait -->
        <ellipse class="halo" cx="174" cy="194" rx="176" ry="178" fill="url(#saffronHalo)"/>

        <!-- Rotating precision lens-aperture rings -->
        <g>
          <circle cx="174" cy="194" r="140" fill="none" stroke="{HAIRLINE_HI}" stroke-width="0.9"/>
          {outer_ticks}
          <animateTransform attributeName="transform" type="rotate" from="0 174 194" to="360 174 194" dur="65s" repeatCount="indefinite"/>
        </g>
        <g>
          <circle cx="174" cy="194" r="112" fill="none" stroke="{SAFFRON}" stroke-width="0.8" stroke-dasharray="6 9" opacity="0.4"/>
          {inner_ticks}
          <animateTransform attributeName="transform" type="rotate" from="360 174 194" to="0 174 194" dur="42s" repeatCount="indefinite"/>
        </g>

        <!-- True-color ASCII Particle Portrait (gather-on-open + magnetic wave!) -->
        <g clip-path="url(#asciiBox)" class="mono" font-size="7.1" font-weight="700" text-anchor="middle">
          {particle_svg}
        </g>
      </g>

      <!-- Top registration bar -->
      <circle cx="24" cy="21.5" r="3" fill="{SAFFRON}"/>
      <text x="35" y="25" class="mono" font-size="9.5" font-weight="600" letter-spacing="1.5" fill="{ASH}">ASCII // PARTICLE RIG</text>
      <text x="318" y="25" text-anchor="end" class="mono" font-size="9" letter-spacing="1.0" fill="{DIM}">1,077 GLYPHS</text>

      <circle class="live" cx="372" cy="21.5" r="3" fill="{LIVE}"/>
      <text x="383" y="25" class="mono" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="{ASH}">OPEN TO WORK &amp; COLLAB</text>
      <text x="932" y="25" text-anchor="end" class="mono" font-size="9.2" letter-spacing="1.2" fill="{MUTED}">INDIA · IST · {esc(updated)}</text>

      <!-- Editorial typography column -->
      <text x="368" y="80" class="mono" font-size="10.2" font-weight="600" letter-spacing="2.2" fill="{SAFFRON}">CS ENGINEER  ·  AI / ML  ·  MOBILE  ·  CLOUD</text>
      <text x="366" y="136" class="sans" font-size="54" font-weight="800" letter-spacing="-2.1" fill="{IVORY}">RAJVARDHAN</text>
      <text x="366" y="186" class="sans" font-size="54" font-weight="800" letter-spacing="-2.1" fill="url(#surnameGrad)">JAGTAP<tspan fill="{IVORY}">.</tspan></text>

      <!-- Hairline rule with animated light glint -->
      <line x1="368" y1="199" x2="920" y2="199" stroke="{HAIRLINE_HI}" stroke-width="1"/>
      <g clip-path="url(#ruleClip)">
        <rect class="sweep" x="368" y="198.2" width="160" height="2" fill="url(#ruleGlint)"/>
      </g>

      <text x="368" y="232" class="sans" font-size="15.5" font-weight="400" fill="{ASH}">Final-year CSE student building <tspan fill="{IVORY}" font-weight="600">calm mobile apps</tspan>, <tspan fill="{IVORY}" font-weight="600">explainable ML</tspan>,</text>
      <text x="368" y="255" class="sans" font-size="15.5" font-weight="400" fill="{ASH}">and <tspan fill="{IVORY}" font-weight="600">cloud-backed systems</tspan> — with a photographer’s eye for clarity.</text>

      <!-- Minimalist credential rows -->
      <rect x="368" y="279" width="234" height="28" rx="6" fill="{BG}" stroke="{HAIRLINE}"/>
      <text x="382" y="297" class="mono" font-size="10.0" fill="{ASH}"><tspan fill="{SAFFRON}">EDU</tspan>  RIT CSE · Final Year</text>

      <rect x="612" y="279" width="144" height="28" rx="6" fill="{BG}" stroke="{HAIRLINE}"/>
      <text x="626" y="297" class="mono" font-size="10.0" fill="{ASH}"><tspan fill="{SAFFRON}">AWS</tspan>  Academy Grad</text>

      <rect class="pillglow" x="766" y="279" width="154" height="28" rx="6" fill="{BG}" stroke="{MARIGOLD}" stroke-width="1"/>
      <text x="843" y="297" text-anchor="middle" class="mono" font-size="9.6" font-weight="700" fill="{MARIGOLD}">CLICK: MAGNETIC ↗</text>

      <!-- Subtle bottom metadata strip -->
      <text x="24" y="372" class="mono" font-size="9.4" letter-spacing="1.1" fill="{MUTED}">“CODING IS LIKE PHOTOGRAPHY — FINDING THE RIGHT PERSPECTIVE.”</text>
      <text x="932" y="372" text-anchor="end" class="mono" font-size="9.8" letter-spacing="0.9" fill="{ASH}"><tspan fill="{MARIGOLD}" font-weight="700">{c["total"]}</tspan> CONTRIBS  ·  <tspan fill="{IVORY}" font-weight="700">{u["public_repos"]}</tspan> REPOS  ·  <tspan fill="{IVORY}" font-weight="700">EN · MR · HI · JP</tspan></text>

      {corner_ticks(12, 50, 312, 288, s=8, col=SAFFRON, op=0.45)}
      <rect class="beam" x="0.75" y="0.75" width="958.5" height="388.5" rx="14" fill="none" stroke="url(#beamGrad)" stroke-width="1.6"/>
    """
    return svg_wrap(960, 390, body, styles, title="Rajvardhan Jagtap — Animated ASCII Particle Portrait")


def render_marquee() -> str:
    styles = f".mono {{ font-family: {MONO}; }}"
    chunk = (
        "SWIFTUI   ◆   JETPACK COMPOSE   ◆   XGBOOST   ◆   SHAP XAI   ◆   "
        "CHROMADB RAG   ◆   FASTAPI   ◆   AWS CLOUD   ◆   TYPESCRIPT   ◆   "
        "STREAMLIT   ◆   CYBERCRIME INTEL   ◆   FIREBASE   ◆   "
    )
    body = f"""
      <defs>
        <linearGradient id="mqFadeL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="{VOID}"/>
          <stop offset="100%" stop-color="{VOID}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="mqFadeR" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="{VOID}" stop-opacity="0"/>
          <stop offset="100%" stop-color="{VOID}"/>
        </linearGradient>
        <clipPath id="mqClip"><rect x="1" y="1" width="958" height="40" rx="8"/></clipPath>
      </defs>
      <rect x="0.5" y="0.5" width="959" height="41" rx="8" fill="{VOID}" stroke="{HAIRLINE}"/>
      <g clip-path="url(#mqClip)">
        <g>
          <text x="0" y="25" class="mono" font-size="10.2" font-weight="600" letter-spacing="1.6" fill="{ASH}" xml:space="preserve">{esc(chunk)}{esc(chunk)}</text>
          <animateTransform attributeName="transform" type="translate" from="0 0" to="-980 0" dur="30s" repeatCount="indefinite"/>
        </g>
        <rect x="0" y="0" width="90" height="42" fill="url(#mqFadeL)"/>
        <rect x="870" y="0" width="90" height="42" fill="url(#mqFadeR)"/>
      </g>
    """
    return svg_wrap(960, 42, body, styles, title="Disciplines Marquee")


def render_telemetry(data: dict) -> str:
    c = data["contributions"]
    u = data["user"]
    b_dt = dt.date.fromisoformat(c["busiest_date"])
    b_str = f"{MONTH_NAMES[b_dt.month-1]} {b_dt.day}, {b_dt.year}"

    # Tiny sparkline of monthly counts inside cell 1
    monthly = [m["count"] for m in c["monthly"]]
    mmax = max(monthly) or 1
    pts = []
    for i, val in enumerate(monthly):
        sx = 156 + i * 6.4
        sy = 78 - (val / mmax) * 28
        pts.append(f"{sx:.1f},{sy:.1f}")
    spark = (
        f'<polyline class="spark" points="{" ".join(pts)}" fill="none" stroke="{MARIGOLD}" '
        f'stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>'
    )
    last_x, last_y = pts[-1].split(",")
    spark_dot = f'<circle class="spdot" cx="{last_x}" cy="{last_y}" r="2.6" fill="{MARIGOLD}"/>'

    cols = [
        ("CONTRIBUTIONS", str(c["total"]), "Last 12 months · live", SAFFRON, True),
        ("PUBLIC REPOS", str(u["public_repos"]), "Mobile · ML · Web · Ops", IVORY, False),
        ("ACTIVE DAYS", str(c["active_days"]), f'Best streak: {c["longest_streak"]}d · now {c["current_streak"]}d', IVORY, False),
        ("PEAK DAY", str(c["busiest_count"]), b_str, IVORY, False),
    ]

    styles = f"""
      .mono {{ font-family: {MONO}; }} .sans {{ font-family: {SANS}; }}
      @keyframes dotPing {{ 0%, 100% {{ opacity: 1; r: 2.6; }} 50% {{ opacity: 0.4; r: 4.5; }} }}
      .spdot {{ animation: dotPing 2.2s ease-in-out infinite; }}
    """
    parts = [f'<rect x="0.5" y="0.5" width="959" height="119" rx="12" fill="{BG}" stroke="{HAIRLINE}"/>']
    for i, (lbl, big, sub, col, has_spark) in enumerate(cols):
        x = i * 240
        if i > 0:
            parts.append(f'<line x1="{x}" y1="20" x2="{x}" y2="100" stroke="{HAIRLINE}"/>')
        parts.append(f'<text x="{x+24}" y="34" class="mono" font-size="9.4" font-weight="600" letter-spacing="1.5" fill="{MUTED}">{esc(lbl)}</text>')
        parts.append(f'<text x="{x+24}" y="79" class="sans" font-size="40" font-weight="800" letter-spacing="-1.6" fill="{col}">{esc(big)}</text>')
        parts.append(f'<text x="{x+24}" y="99" class="mono" font-size="9.5" fill="{ASH}">{esc(sub)}</text>')
        if has_spark:
            parts.append(spark + spark_dot)
    return svg_wrap(960, 120, "".join(parts), styles, title="GitHub Telemetry Ledger")


def render_heatmap(data: dict) -> str:
    c = data["contributions"]
    days = c["days"]
    first_dt = dt.date.fromisoformat(days[0]["date"])
    leading = (first_dt.weekday() + 1) % 7
    padded = [None] * leading + days

    cell = 13.6
    gap = 3.2
    step = cell + gap
    gx = 48
    gy = 66

    rects = []
    month_marks = []
    seen_months = set()
    for idx, d in enumerate(padded):
        col = idx // 7
        row = idx % 7
        if col >= 53 or d is None:
            continue
        x = gx + col * step
        y = gy + row * step
        lvl = max(0, min(4, int(d["level"])))
        fill = HEAT_COLORS[lvl]
        dt_obj = dt.date.fromisoformat(d["date"])
        if dt_obj.day <= 7 and (dt_obj.year, dt_obj.month) not in seen_months and col < 51:
            seen_months.add((dt_obj.year, dt_obj.month))
            month_marks.append(
                f'<text x="{x:.1f}" y="{gy-10}" class="mono" font-size="9.2" fill="{MUTED}">{MONTH_NAMES[dt_obj.month-1]}</text>'
            )
        stroke = f' stroke="{MARIGOLD}" stroke-width="0.6" stroke-opacity="0.55"' if lvl == 4 else ""
        rects.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{cell}" height="{cell}" rx="2.8" fill="{fill}"{stroke}>'
            f'<title>{d["date"]}: {d["count"]} contributions</title></rect>'
        )

    day_labels = "".join(
        f'<text x="38" y="{gy + r*step + 10.5:.1f}" text-anchor="end" class="mono" font-size="8.8" fill="{DIM}">{lbl}</text>'
        for r, lbl in [(1, "Mon"), (3, "Wed"), (5, "Fri")]
    )

    lx = 804
    legend = [f'<text x="{lx-10}" y="30" text-anchor="end" class="mono" font-size="9" letter-spacing="1" fill="{MUTED}">LESS</text>']
    for i, col in enumerate(HEAT_COLORS):
        legend.append(f'<rect x="{lx + i*15}" y="20" width="11" height="11" rx="2.2" fill="{col}"/>')
    legend.append(f'<text x="{lx + 5*15 + 4}" y="30" class="mono" font-size="9" letter-spacing="1" fill="{MUTED}">MORE</text>')

    styles = f"""
      .mono {{ font-family: {MONO}; }}
      @keyframes filmSweep {{
        0% {{ transform: translateX(-180px); }}
        100% {{ transform: translateX(1080px); }}
      }}
      .shimmer {{ animation: filmSweep 8s ease-in-out infinite; }}
    """
    body = f"""
      <defs>
        <linearGradient id="filmShimmer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="{MARIGOLD}" stop-opacity="0"/>
          <stop offset="50%" stop-color="{MARIGOLD}" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="{MARIGOLD}" stop-opacity="0"/>
        </linearGradient>
        <clipPath id="hmClip"><rect x="44" y="62" width="896" height="122" rx="4"/></clipPath>
      </defs>
      <rect x="0.5" y="0.5" width="959" height="209" rx="12" fill="{BG}" stroke="{HAIRLINE}"/>
      <text x="24" y="30" class="mono" font-size="10.2" font-weight="700" letter-spacing="1.6" fill="{SAFFRON}">EXPOSURE LOG</text>
      <text x="144" y="30" class="mono" font-size="10.2" fill="{ASH}">{c["total"]} contributions · {esc(c["range_start"])} → {esc(c["range_end"])}</text>
      {"".join(legend)}
      <line x1="24" y1="43" x2="936" y2="43" stroke="{HAIRLINE}"/>
      {"".join(month_marks)}
      {day_labels}
      <g clip-path="url(#hmClip)">
        {"".join(rects)}
        <rect class="shimmer" x="44" y="62" width="120" height="122" fill="url(#filmShimmer)"/>
      </g>
      <text x="24" y="195" class="mono" font-size="9" letter-spacing="0.8" fill="{DIM}">DAILY AUTO-SYNC  ·  github.com/users/Raj1952/contributions</text>
    """
    return svg_wrap(960, 210, body, styles, title="Contribution Exposure Log")


def render_activity(data: dict) -> str:
    c = data["contributions"]
    monthly = c["monthly"]
    max_val = max((m["count"] for m in monthly), default=1) or 1

    styles = f"""
      .mono {{ font-family: {MONO}; }}
      .sans {{ font-family: {SANS}; }}
      @keyframes peakPulse {{ 0%, 100% {{ opacity: 1; }} 50% {{ opacity: 0.78; }} }}
      .peak {{ animation: peakPulse 3s ease-in-out infinite; }}
    """

    cx0, cy0, ch, slot, bw = 38, 60, 96, 44, 24
    grid = []
    for frac in [0.0, 0.5, 1.0]:
        gy = cy0 + ch * (1 - frac)
        grid.append(f'<line x1="{cx0}" y1="{gy:.1f}" x2="566" y2="{gy:.1f}" stroke="{HAIRLINE}" stroke-dasharray="2 4"/>')
        if frac > 0:
            grid.append(f'<text x="{cx0-10}" y="{gy+3:.1f}" text-anchor="end" class="mono" font-size="8.5" fill="{DIM}">{round(max_val*frac)}</text>')

    bars = []
    for i, m in enumerate(monthly):
        cnt = m["count"]
        m_num = int(m["ym"].split("-")[1])
        lbl = MONTH_NAMES[m_num - 1]
        bx = cx0 + 10 + i * slot
        bh = (cnt / max_val) * (ch - 8) if cnt > 0 else 2
        by = cy0 + ch - bh
        is_peak = cnt == max_val and cnt > 0
        fill = MARIGOLD if is_peak else (AMBER_DEEP if cnt >= 20 else ("#59380A" if cnt > 0 else "#191D27"))
        cls = ' class="peak"' if is_peak else ""
        bars.append(f'<rect{cls} x="{bx}" y="{by:.1f}" width="{bw}" height="{bh:.1f}" rx="3" fill="{fill}"/>')
        if cnt > 0:
            bars.append(
                f'<text x="{bx+bw/2:.1f}" y="{by-6:.1f}" text-anchor="middle" class="mono" '
                f'font-size="9" font-weight="{"700" if is_peak else "500"}" fill="{IVORY if is_peak else ASH}">{cnt}</text>'
            )
        bars.append(
            f'<text x="{bx+bw/2:.1f}" y="{cy0+ch+16}" text-anchor="middle" class="mono" '
            f'font-size="9" fill="{IVORY if is_peak else MUTED}">{lbl}</text>'
        )

    # Right column: 3 crisp Focus Area rows (hairline editorial, no fake numbers!)
    focus_items = [
        ("Explainable AI & ML", "Forecasting, SHAP & multi-user RAG", SAFFRON),
        ("Native Mobile Systems", "SwiftUI & Jetpack Compose care apps", IVORY),
        ("Cloud & Interactive Web", "AWS, CI/CD & TypeScript experiences", ASH),
    ]
    focus_svg = []
    for i, (title, sub, dot_col) in enumerate(focus_items):
        fy = 66 + i * 38
        if i > 0:
            focus_svg.append(f'<line x1="606" y1="{fy-12}" x2="932" y2="{fy-12}" stroke="{HAIRLINE}"/>')
        focus_svg.append(f'<circle cx="612" cy="{fy+2}" r="3" fill="{dot_col}"/>')
        focus_svg.append(f'<text x="625" y="{fy+6}" class="sans" font-size="13" font-weight="600" fill="{IVORY}">{esc(title)}</text>')
        focus_svg.append(f'<text x="625" y="{fy+21}" class="mono" font-size="9.5" fill="{MUTED}">{esc(sub)}</text>')

    body = f"""
      <rect x="0.5" y="0.5" width="959" height="193" rx="12" fill="{BG}" stroke="{HAIRLINE}"/>
      <text x="24" y="30" class="mono" font-size="10.2" font-weight="700" letter-spacing="1.6" fill="{SAFFRON}">MONTHLY CADENCE</text>
      <text x="566" y="30" text-anchor="end" class="mono" font-size="9.2" fill="{DIM}">PEAK: JUN ({max_val})</text>
      <line x1="24" y1="43" x2="566" y2="43" stroke="{HAIRLINE}"/>
      {"".join(grid)}
      {"".join(bars)}

      <line x1="586" y1="20" x2="586" y2="174" stroke="{HAIRLINE}"/>
      <text x="606" y="30" class="mono" font-size="10.2" font-weight="700" letter-spacing="1.6" fill="{SAFFRON}">CRAFT FOCUS</text>
      <line x1="606" y1="43" x2="932" y2="43" stroke="{HAIRLINE}"/>
      {"".join(focus_svg)}
    """
    return svg_wrap(960, 194, body, styles, title="Monthly Cadence and Craft Focus")


def render_stack() -> str:
    styles = f".mono {{ font-family: {MONO}; }}"
    rows = [
        ("LANGUAGES", ["Python", "Kotlin", "Swift", "TypeScript", "Java", "C", "SQL"]),
        ("AI & DATA", ["TensorFlow", "scikit-learn", "XGBoost", "SHAP", "ChromaDB", "Pandas", "NumPy"]),
        ("APP & WEB", ["SwiftUI", "Jetpack Compose", "Flutter", "FastAPI", "Streamlit", "HTML / CSS"]),
        ("CLOUD / OPS", ["AWS", "Firebase", "Supabase", "GitHub Actions", "Docker", "Jenkins", "Git"]),
    ]
    out = [
        f'<rect x="0.5" y="0.5" width="959" height="175" rx="12" fill="{BG}" stroke="{HAIRLINE}"/>',
        f'<text x="24" y="29" class="mono" font-size="10.2" font-weight="700" letter-spacing="1.6" fill="{SAFFRON}">TOOLKIT INDEX</text>',
        f'<text x="936" y="29" text-anchor="end" class="mono" font-size="9.2" letter-spacing="1" fill="{DIM}">VERIFIED ACROSS SHIPPED REPOS</text>',
    ]
    for r, (label, items) in enumerate(rows):
        y = 42 + r * 32
        out.append(f'<line x1="24" y1="{y}" x2="936" y2="{y}" stroke="{HAIRLINE}"/>')
        out.append(f'<text x="24" y="{y+20}" class="mono" font-size="9.4" font-weight="600" letter-spacing="1.1" fill="{ASH}">{esc(label)}</text>')
        px = 144.0
        for item in items:
            pw = max(44, len(item) * 6.5 + 22)
            out.append(
                f'<rect x="{px:.0f}" y="{y+6}" width="{pw:.0f}" height="20" rx="4" fill="{SURFACE}" stroke="{HAIRLINE_HI}"/>'
                f'<text x="{px+pw/2:.1f}" y="{y+19.5}" text-anchor="middle" class="mono" font-size="9.8" fill="{IVORY}">{esc(item)}</text>'
            )
            px += pw + 8
    return svg_wrap(960, 176, "".join(out), styles, title="Toolkit Index")


def render_section_work(data: dict) -> str:
    n = data["user"]["public_repos"]
    styles = f".mono {{ font-family: {MONO}; }}"
    body = f"""
      <text x="2" y="28" class="mono" font-size="10.5" font-weight="700" letter-spacing="2.0" fill="{SAFFRON}">SELECTED WORK</text>
      <line x1="146" y1="24" x2="774" y2="24" stroke="{HAIRLINE_HI}"/>
      <text x="958" y="28" text-anchor="end" class="mono" font-size="9.8" letter-spacing="0.8" fill="{ASH}">6 featured  ·  {n} public repos ↗</text>
    """
    return svg_wrap(960, 42, body, styles, title="Selected Work")


def render_repo_card(repo: dict, col: int) -> str:
    x_off = [0, 4, 8][col]
    name = repo["name"]
    lang = repo["language"] or "Code"
    stars = repo["stars"]
    pushed = repo.get("pushed_at", "")
    tag, b1, b2, is_flagship = REPO_META.get(
        name, ("PROJECT", repo.get("description", "")[:42], repo.get("description", "")[42:84], False)
    )
    top_bar = MARIGOLD if is_flagship else HAIRLINE_HI
    top_w = 56 if is_flagship else 28
    dot_col = MARIGOLD if is_flagship else ASH
    star_part = (
        f'<text x="{x_off+292}" y="128" text-anchor="end" class="mono" font-size="10" font-weight="600" fill="{MARIGOLD}">★ {stars}</text>'
        if stars > 0
        else f'<text x="{x_off+292}" y="128" text-anchor="end" class="mono" font-size="9.5" fill="{MUTED}">view ↗</text>'
    )
    styles = f".mono {{ font-family: {MONO}; }} .sans {{ font-family: {SANS}; }}"
    body = f"""
      <rect x="{x_off+0.5}" y="0.5" width="311" height="147" rx="12" fill="{BG}" stroke="{HAIRLINE_HI if is_flagship else HAIRLINE}"/>
      <rect x="{x_off+20}" y="0.5" width="{top_w}" height="2.4" rx="1.2" fill="{top_bar}"/>
      <text x="{x_off+20}" y="28" class="mono" font-size="9" font-weight="700" letter-spacing="1.2" fill="{SAFFRON if is_flagship else MUTED}">{esc(tag)}</text>
      <text x="{x_off+292}" y="28" text-anchor="end" class="mono" font-size="8.6" fill="{DIM}">{esc(pushed)}</text>

      <text x="{x_off+20}" y="55" class="sans" font-size="17" font-weight="700" letter-spacing="-0.3" fill="{IVORY}">{esc(name)}</text>
      <text x="{x_off+20}" y="79" class="sans" font-size="12" fill="{ASH}">{esc(b1)}</text>
      <text x="{x_off+20}" y="97" class="sans" font-size="12" fill="{ASH}">{esc(b2)}</text>

      <line x1="{x_off+20}" y1="112" x2="{x_off+292}" y2="112" stroke="{HAIRLINE}"/>
      <circle cx="{x_off+24}" cy="124.5" r="3" fill="{dot_col}"/>
      <text x="{x_off+33}" y="128" class="mono" font-size="9.8" fill="{ASH}">{esc(lang)}</text>
      {star_part}
    """
    return svg_wrap(320, 148, body, styles, title=f"{name} repository")


def render_footer(data: dict) -> str:
    updated = data.get("updated_at", "")
    styles = f".mono {{ font-family: {MONO}; }}"
    body = f"""
      <rect x="0.5" y="0.5" width="959" height="47" rx="10" fill="{VOID}" stroke="{HAIRLINE}"/>
      <g>
        <circle cx="26" cy="24" r="6" fill="none" stroke="{SAFFRON}" stroke-width="1.1" stroke-dasharray="3 2.5"/>
        <circle cx="26" cy="24" r="1.8" fill="{MARIGOLD}"/>
        <animateTransform attributeName="transform" type="rotate" from="0 26 24" to="360 26 24" dur="18s" repeatCount="indefinite"/>
      </g>
      <text x="44" y="27.5" class="mono" font-size="9.6" letter-spacing="1.2" fill="{ASH}">RAJVARDHAN JAGTAP <tspan fill="{DIM}">·</tspan> FINDING THE RIGHT PERSPECTIVE</text>
      <text x="936" y="27.5" text-anchor="end" class="mono" font-size="9.4" letter-spacing="1.0" fill="{MUTED}">AUTO-SYNCED {esc(updated)}  ·  <tspan fill="{LIVE}">● LIVE</tspan></text>
    """
    return svg_wrap(960, 48, body, styles, title="Profile Colophon")


def main() -> int:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    CARDS_DIR.mkdir(parents=True, exist_ok=True)
    # Remove old unused pillar/footer-bar cards from prior theme
    for old in ("pillars.svg", "footer-bar.svg"):
        p = CARDS_DIR / old
        if p.exists():
            p.unlink()

    (CARDS_DIR / "hero.svg").write_text(render_hero(data), encoding="utf-8")
    (CARDS_DIR / "marquee.svg").write_text(render_marquee(), encoding="utf-8")
    (CARDS_DIR / "telemetry.svg").write_text(render_telemetry(data), encoding="utf-8")
    (CARDS_DIR / "heatmap.svg").write_text(render_heatmap(data), encoding="utf-8")
    (CARDS_DIR / "activity.svg").write_text(render_activity(data), encoding="utf-8")
    (CARDS_DIR / "stack.svg").write_text(render_stack(), encoding="utf-8")
    (CARDS_DIR / "section-work.svg").write_text(render_section_work(data), encoding="utf-8")
    (CARDS_DIR / "footer.svg").write_text(render_footer(data), encoding="utf-8")

    for i, repo in enumerate(data["featured_repos"][:6]):
        fname = f"repo-{repo['name'].lower()}.svg"
        (CARDS_DIR / fname).write_text(render_repo_card(repo, i % 3), encoding="utf-8")

    # Strictly validate every generated SVG as well-formed XML
    import xml.etree.ElementTree as ET
    for svg_file in sorted(CARDS_DIR.glob("*.svg")):
        ET.fromstring(svg_file.read_text(encoding="utf-8"))

    print(f"Rendered & XML-validated {len(list(CARDS_DIR.glob('*.svg')))} Marigold & Carbon SVGs into {CARDS_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
