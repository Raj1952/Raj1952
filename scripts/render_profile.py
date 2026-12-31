#!/usr/bin/env python3
"""Render Obsidian Darkroom // Terminal ASCII SVG profile cards (stdlib only)."""
from __future__ import annotations

import datetime as dt
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "github_data.json"
ASCII_PATH = ROOT / "data" / "avatar_ascii.txt"
CARDS_DIR = ROOT / "cards"

# ── Palette: Obsidian Darkroom + Kodachrome Amber ────────────────────────────
BG = "#0B0D12"
SURFACE = "#11151E"
SURFACE_ALT = "#0D1017"
BORDER = "#222938"
BORDER_BRIGHT = "#334155"
TEXT = "#F1F5F9"
TEXT_DIM = "#94A3B8"
TEXT_MUTED = "#64748B"
AMBER = "#F59E0B"
AMBER_SOFT = "#FDE68A"
AMBER_DARK = "#78350F"
CYAN = "#38BDF8"
EMERALD = "#34D399"
CORAL = "#FB7185"

HEAT_COLORS = ["#161B26", "#45280D", "#7C3F0E", "#C26A09", "#F59E0B"]

LANG_COLORS = {
    "Swift": "#F05138",
    "Kotlin": "#A97BFF",
    "Python": "#38BDF8",
    "Jupyter Notebook": "#F59E0B",
    "TypeScript": "#3B82F6",
    "JavaScript": "#FACC15",
    "Java": "#EA580C",
    "C": "#94A3B8",
    "HTML": "#FB7185",
}

MONO = "ui-monospace, 'SFMono-Regular', 'Cascadia Code', 'JetBrains Mono', Menlo, Consolas, 'Liberation Mono', monospace"
SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', Helvetica, Arial, sans-serif"

REPO_BLURBS = {
    "CareCircle-iOS": (
        "Award-winning elderly care app connecting",
        "seniors & families. SwiftUI + Firebase.",
    ),
    "CareCircle-Android": (
        "Native Android companion to CareCircle-iOS",
        "built with Jetpack Compose & Material 3.",
    ),
    "WorldCup26": (
        "Calibrated World Cup 2026 forecasting with",
        "XGBoost, RPS & Streamlit — updated daily.",
    ),
    "Locality": (
        "Mumbai location intelligence across 137",
        "localities using OSM, ML & Streamlit.",
    ),
    "XCropStress": (
        "Random Forest + SHAP Explainable AI for",
        "early drought & heat crop stress detection.",
    ),
    "slipvault": (
        "Zero-gravity browser platformer crafted",
        "with crisp physics in TypeScript.",
    ),
}

REPO_TAGS = {
    "CareCircle-iOS": "MOBILE · HEALTH",
    "CareCircle-Android": "ANDROID · COMPOSE",
    "WorldCup26": "ML · FORECASTING",
    "Locality": "GEO · ML",
    "XCropStress": "XAI · SHAP",
    "slipvault": "GAME · WEB",
}

REPO_ACCENTS = {
    "CareCircle-iOS": CORAL,
    "CareCircle-Android": EMERALD,
    "WorldCup26": AMBER,
    "Locality": CYAN,
    "XCropStress": EMERALD,
    "slipvault": "#A78BFA",
}

MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def esc(text: object) -> str:
    return html.escape(str(text), quote=True)


def svg_wrap(w: int, h: int, body: str, styles: str = "", title: str = "") -> str:
    t = f"<title>{esc(title)}</title>" if title else ""
    st = f"<style>{styles}</style>" if styles else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
        f'viewBox="0 0 {w} {h}" role="img">{t}{st}{body}</svg>\n'
    )


def corner_brackets(x: float, y: float, w: float, h: float, size: float = 10, color: str = AMBER) -> str:
    x2, y2 = x + w, y + h
    return (
        f'<path d="M{x},{y+size} L{x},{y} L{x+size},{y} '
        f'M{x2-size},{y} L{x2},{y} L{x2},{y+size} '
        f'M{x2},{y2-size} L{x2},{y2} L{x2-size},{y2} '
        f'M{x+size},{y2} L{x},{y2} L{x},{y2-size}" '
        f'fill="none" stroke="{color}" stroke-width="1.6" stroke-linecap="square" opacity="0.9"/>'
    )


def ascii_char_color(ch: str) -> str:
    if ch in " .":
        return "#1E293B"
    if ch in ",:":
        return "#3B4256"
    if ch in ";-":
        return "#6B7280"
    if ch == "=":
        return "#B45309"
    if ch in "+*":
        return AMBER
    return AMBER_SOFT


def render_ascii_portrait(lines: list[str], x0: float, y0: float, line_h: float = 10.6, font_size: float = 8.9) -> str:
    out = []
    for i, line in enumerate(lines):
        # Group consecutive chars with identical color to keep SVG super lean
        spans = []
        cur_color = None
        buf = []
        for ch in line:
            col = ascii_char_color(ch)
            if col == cur_color:
                buf.append(ch)
            else:
                if buf:
                    spans.append(f'<tspan fill="{cur_color}">{esc("".join(buf))}</tspan>')
                cur_color = col
                buf = [ch]
        if buf:
            spans.append(f'<tspan fill="{cur_color}">{esc("".join(buf))}</tspan>')
        y = y0 + i * line_h
        out.append(
            f'<text x="{x0}" y="{y:.1f}" font-family="{MONO}" font-size="{font_size}" '
            f'textLength="226" lengthAdjust="spacing" xml:space="preserve">{"".join(spans)}</text>'
        )
    return "".join(out)


def render_hero(data: dict, ascii_lines: list[str]) -> str:
    c = data["contributions"]
    u = data["user"]
    total = c["total"]
    repos = u["public_repos"]
    streak = c["longest_streak"]
    updated = data.get("updated_at", "")

    styles = f"""
      .mono {{ font-family: {MONO}; }}
      .sans {{ font-family: {SANS}; }}
      @keyframes blink {{ 0%, 49% {{ opacity: 1; }} 50%, 100% {{ opacity: 0.15; }} }}
      @keyframes recPulse {{ 0%, 100% {{ opacity: 1; }} 50% {{ opacity: 0.3; }} }}
      @keyframes scan {{
        0% {{ transform: translateY(0px); opacity: 0; }}
        15% {{ opacity: 0.22; }}
        85% {{ opacity: 0.22; }}
        100% {{ transform: translateY(206px); opacity: 0; }}
      }}
      @keyframes fadeUp {{
        from {{ opacity: 0.01; transform: translateY(4px); }}
        to {{ opacity: 1; transform: translateY(0); }}
      }}
      .cursor {{ animation: blink 1.1s steps(1) infinite; }}
      .rec {{ animation: recPulse 1.8s ease-in-out infinite; }}
      .scanline {{ animation: scan 5.5s linear infinite; }}
    """

    # Subtle background dot grid (darkroom mat)
    defs = """
      <defs>
        <pattern id="dotgrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.85" fill="#1D2433"/>
        </pattern>
        <linearGradient id="amberLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
          <stop offset="25%" stop-color="#F59E0B" stop-opacity="0.9"/>
          <stop offset="75%" stop-color="#38BDF8" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
          <stop offset="50%" stop-color="#F59E0B" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
        </linearGradient>
        <clipPath id="vfClip">
          <rect x="24" y="60" width="244" height="214" rx="8"/>
        </clipPath>
      </defs>
    """

    ascii_svg = render_ascii_portrait(ascii_lines, x0=33, y0=78, line_h=10.0, font_size=8.9)

    # Chip helper
    def chip(x: float, y: float, label: str, val: str, accent: str) -> str:
        lw = len(label) * 6.0 + len(val) * 7.2 + 34
        return (
            f'<rect x="{x}" y="{y}" width="{lw:.0f}" height="28" rx="6" fill="#0B0E15" stroke="{BORDER}"/>'
            f'<circle cx="{x+12}" cy="{y+14}" r="3" fill="{accent}"/>'
            f'<text x="{x+21}" y="{y+18}" class="mono" font-size="10.5" fill="{TEXT_MUTED}">{esc(label)}</text>'
            f'<text x="{x+21+len(label)*6.5+4:.0f}" y="{y+18}" class="mono" font-size="11" font-weight="700" fill="{TEXT}">{esc(val)}</text>'
        ), lw

    chips_spec = [
        ("REPOS", str(repos), CYAN),
        ("CONTRIBS", str(total), AMBER),
        ("PEAK", f"{streak}d streak", EMERALD),
        ("STATUS", "OPEN TO COLLAB", CORAL),
    ]
    cx = 304.0
    chips_svg = []
    for lbl, val, acc in chips_spec:
        part, cw = chip(cx, 250, lbl, val, acc)
        chips_svg.append(part)
        cx += cw + 10

    body = f"""
      {defs}
      <rect x="0.5" y="0.5" width="959" height="317" rx="14" fill="{BG}" stroke="{BORDER}"/>
      <rect x="1" y="1" width="958" height="316" rx="14" fill="url(#dotgrid)" opacity="0.65"/>

      <!-- Terminal top bar -->
      <path d="M1,15 A14,14 0 0,1 15,1 L945,1 A14,14 0 0,1 959,15 L959,40 L1,40 Z" fill="{SURFACE}"/>
      <line x1="1" y1="40" x2="959" y2="40" stroke="{BORDER}"/>
      <circle cx="22" cy="20.5" r="4.5" fill="#EF4444" opacity="0.85"/>
      <circle cx="38" cy="20.5" r="4.5" fill="#F59E0B" opacity="0.85"/>
      <circle cx="54" cy="20.5" r="4.5" fill="#10B981" opacity="0.85"/>
      <text x="76" y="24.5" class="mono" font-size="11.5" fill="{TEXT_DIM}">rajvardhan@rit-cse:<tspan fill="{AMBER}">~/profile</tspan>  <tspan fill="{TEXT_MUTED}">—  zsh</tspan></text>

      <!-- Live viewfinder badge -->
      <rect x="780" y="10" width="160" height="21" rx="10.5" fill="#0B0E15" stroke="{BORDER}"/>
      <circle class="rec" cx="795" cy="20.5" r="3.5" fill="#EF4444"/>
      <text x="805" y="24" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="{TEXT_DIM}">REC · INDIA · IST</text>

      <!-- Left: ASCII Portrait in Camera Viewfinder -->
      <rect x="24" y="60" width="244" height="214" rx="8" fill="#06080C" stroke="{BORDER}"/>
      <g clip-path="url(#vfClip)">
        {ascii_svg}
        <rect class="scanline" x="24" y="60" width="244" height="8" fill="url(#scanGrad)"/>
      </g>
      {corner_brackets(20, 56, 252, 222, size=11, color=AMBER)}
      <!-- Subtle center crosshair -->
      <line x1="141" y1="167" x2="151" y2="167" stroke="{AMBER}" stroke-width="0.9" opacity="0.4"/>
      <line x1="146" y1="162" x2="146" y2="172" stroke="{AMBER}" stroke-width="0.9" opacity="0.4"/>
      <!-- Viewfinder metadata bar -->
      <text x="26" y="294" class="mono" font-size="9.5" letter-spacing="0.7" fill="{TEXT_MUTED}">FRAME 024  ·  ISO 400  ·  f/1.8  ·  1/250s</text>

      <!-- Right: Identity + Terminal Bio -->
      <g>
        <text x="304" y="79" class="mono" font-size="11" letter-spacing="1.6" fill="{AMBER}">$ whoami --verbose</text>
        <text x="304" y="116" class="sans" font-size="33" font-weight="800" letter-spacing="-0.8" fill="{TEXT}">Rajvardhan Jagtap</text>
        <rect x="304" y="128" width="626" height="1.5" fill="url(#amberLine)"/>

        <text x="304" y="151" class="mono" font-size="12.5" font-weight="600" fill="{CYAN}">CS Engineer<tspan fill="{TEXT_MUTED}">  ·  </tspan><tspan fill="{AMBER_SOFT}">AI / ML</tspan><tspan fill="{TEXT_MUTED}">  ·  </tspan><tspan fill="{EMERALD}">Native Mobile</tspan><tspan fill="{TEXT_MUTED}">  ·  </tspan><tspan fill="{TEXT_DIM}">Cloud</tspan></text>

        <text x="304" y="177" class="mono" font-size="11.5" fill="{TEXT_MUTED}">edu   <tspan fill="{AMBER}">›</tspan>  <tspan fill="{TEXT_DIM}">Final Year CSE @ Rajarambapu Institute of Technology</tspan></text>
        <text x="304" y="196" class="mono" font-size="11.5" fill="{TEXT_MUTED}">focus <tspan fill="{AMBER}">›</tspan>  <tspan fill="{TEXT_DIM}">ML · Cybercrime Intelligence · GenAI · SwiftUI / Kotlin</tspan></text>
        <text x="304" y="215" class="mono" font-size="11.5" fill="{TEXT_MUTED}">cert  <tspan fill="{AMBER}">›</tspan>  <tspan fill="{TEXT_DIM}">AWS Academy Graduate (Cloud Computing)</tspan></text>
        <text x="304" y="234" class="mono" font-size="11.5" fill="{TEXT_MUTED}">lang  <tspan fill="{AMBER}">›</tspan>  <tspan fill="{TEXT_DIM}">English · Marathi · Hindi · Japanese (JLPT N5/N4)</tspan><tspan class="cursor" fill="{AMBER}"> _</tspan></text>

        {"".join(chips_svg)}

        <text x="304" y="294" class="mono" font-size="10.2" font-style="italic" fill="{TEXT_MUTED}">“Coding is like photography — it's all about finding the right perspective.”</text>
        <text x="932" y="294" text-anchor="end" class="mono" font-size="9.5" fill="#475569">sync {esc(updated)}</text>
      </g>
    """
    return svg_wrap(960, 318, body, styles, title="Rajvardhan Jagtap — Obsidian Terminal ASCII Hero")


def render_pillars() -> str:
    styles = f".mono {{ font-family: {MONO}; }} .sans {{ font-family: {SANS}; }}"
    cards = [
        {
            "idx": "01",
            "title": "AI & EXPLAINABLE ML",
            "accent": AMBER,
            "desc1": "Calibrated forecasting, SHAP explainability,",
            "desc2": "multi-user RAG & spatial intelligence.",
            "foot": "WorldCup26 · Locality · XCropStress",
            "ascii": ["┌─┬─┐", "│█│▓│", "│▓│░│", "└─┴─┘"],
        },
        {
            "idx": "02",
            "title": "NATIVE MOBILE APPS",
            "accent": EMERALD,
            "desc1": "Calm, human-first elderly care built",
            "desc2": "natively in SwiftUI & Jetpack Compose.",
            "foot": "CareCircle-iOS · CareCircle-Android",
            "ascii": ["┌───┐", "│ · │", "│   │", "└─●─┘"],
        },
        {
            "idx": "03",
            "title": "CLOUD, WEB & GAMES",
            "accent": CYAN,
            "desc1": "CI/CD pipelines, AWS cloud foundations",
            "desc2": "& interactive TypeScript web builds.",
            "foot": "Portfolio · slipvault · Jenkins CI/CD",
            "ascii": ["  ●  ", " / \\ ", "●───●", " \\_/ "],
        },
    ]
    parts = []
    for i, item in enumerate(cards):
        x = i * 324
        acc = item["accent"]
        mini = "".join(
            f'<text x="{x+262}" y="{44 + row*13}" class="mono" font-size="11.5" '
            f'fill="{acc}" opacity="0.88" xml:space="preserve">{esc(ln)}</text>'
            for row, ln in enumerate(item["ascii"])
        )
        parts.append(
            f"""
            <rect x="{x+0.5}" y="0.5" width="311" height="143" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
            <rect x="{x+18}" y="0.5" width="44" height="2.5" rx="1.2" fill="{acc}"/>
            <text x="{x+20}" y="29" class="mono" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="{acc}">[{item["idx"]}] {esc(item["title"])}</text>
            {mini}
            <text x="{x+20}" y="62" class="sans" font-size="12.5" fill="{TEXT_DIM}">{esc(item["desc1"])}</text>
            <text x="{x+20}" y="80" class="sans" font-size="12.5" fill="{TEXT_DIM}">{esc(item["desc2"])}</text>
            <line x1="{x+20}" y1="104" x2="{x+292}" y2="104" stroke="{BORDER}" stroke-dasharray="2 3"/>
            <text x="{x+20}" y="125" class="mono" font-size="10.2" fill="{TEXT_MUTED}">$ {esc(item["foot"])}</text>
            """
        )
    return svg_wrap(960, 144, "".join(parts), styles, title="Focus Pillars")


def render_heatmap(data: dict) -> str:
    c = data["contributions"]
    days = c["days"]
    total = c["total"]

    # Pad leading weekday so row 0 is Sunday (GitHub format)
    first_dt = dt.date.fromisoformat(days[0]["date"])
    leading = (first_dt.weekday() + 1) % 7  # Sun=0..Sat=6
    padded = [None] * leading + days

    cell = 13.5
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
        if col >= 54:
            continue
        x = gx + col * step
        y = gy + row * step
        if d is None:
            continue
        lvl = max(0, min(4, int(d["level"])))
        fill = HEAT_COLORS[lvl]
        dt_obj = dt.date.fromisoformat(d["date"])
        if dt_obj.day <= 7 and (dt_obj.year, dt_obj.month) not in seen_months and col < 52:
            seen_months.add((dt_obj.year, dt_obj.month))
            month_marks.append(
                f'<text x="{x}" y="{gy-10}" class="mono" font-size="9.5" fill="{TEXT_MUTED}">{MONTH_NAMES[dt_obj.month-1]}</text>'
            )
        stroke = f' stroke="#FDE68A" stroke-width="0.6" stroke-opacity="0.45"' if lvl == 4 else ""
        rects.append(
            f'<rect x="{x}" y="{y}" width="{cell}" height="{cell}" rx="3" fill="{fill}"{stroke}>'
            f'<title>{d["date"]}: {d["count"]} contributions</title></rect>'
        )

    day_labels = "".join(
        f'<text x="44" y="{gy + r*step + 10}" text-anchor="end" class="mono" font-size="9" fill="{TEXT_MUTED}">{lbl}</text>'
        for r, lbl in [(1, "Mon"), (3, "Wed"), (5, "Fri")]
    )

    legend_x = 796
    legend = [
        f'<text x="{legend_x-8}" y="30" text-anchor="end" class="mono" font-size="9.5" fill="{TEXT_MUTED}">LESS</text>'
    ]
    for i, col in enumerate(HEAT_COLORS):
        legend.append(
            f'<rect x="{legend_x + i*15}" y="20" width="11" height="11" rx="2.5" fill="{col}"/>'
        )
    legend.append(
        f'<text x="{legend_x + 5*15 + 4}" y="30" class="mono" font-size="9.5" fill="{TEXT_MUTED}">MORE</text>'
    )

    styles = f".mono {{ font-family: {MONO}; }} .sans {{ font-family: {SANS}; }}"
    body = f"""
      <rect x="0.5" y="0.5" width="959" height="207" rx="12" fill="{BG}" stroke="{BORDER}"/>
      <text x="24" y="30" class="mono" font-size="11" font-weight="700" letter-spacing="1.4" fill="{AMBER}">// COMMIT EXPOSURE LOG</text>
      <text x="220" y="30" class="mono" font-size="11" fill="{TEXT_DIM}">{total} contributions in the last 12 months</text>
      {"".join(legend)}
      <line x1="24" y1="42" x2="936" y2="42" stroke="{BORDER}" stroke-dasharray="2 4"/>
      {"".join(month_marks)}
      {day_labels}
      {"".join(rects)}
      <text x="24" y="193" class="mono" font-size="9.5" fill="{TEXT_MUTED}">SOURCE: github.com/users/Raj1952/contributions  ·  auto-refreshed daily</text>
      <text x="936" y="193" text-anchor="end" class="mono" font-size="9.5" fill="{TEXT_MUTED}">{esc(c["range_start"])}  →  {esc(c["range_end"])}</text>
    """
    return svg_wrap(960, 208, body, styles, title="Contribution Exposure Log")


def render_activity(data: dict) -> str:
    c = data["contributions"]
    monthly = c["monthly"]
    max_val = max((m["count"] for m in monthly), default=1) or 1

    styles = f"""
      .mono {{ font-family: {MONO}; }}
      .sans {{ font-family: {SANS}; }}
      @keyframes peakGlow {{
        0%, 100% {{ opacity: 1; }}
        50% {{ opacity: 0.78; }}
      }}
      .bar-peak {{ animation: peakGlow 2.8s ease-in-out infinite; }}
    """

    chart_x = 32
    chart_y = 58
    chart_h = 98
    slot_w = 45
    bar_w = 24

    grid = []
    for frac in [0.0, 0.5, 1.0]:
        gy = chart_y + chart_h * (1 - frac)
        val = round(max_val * frac)
        grid.append(f'<line x1="{chart_x}" y1="{gy:.1f}" x2="574" y2="{gy:.1f}" stroke="{BORDER}" stroke-dasharray="2 4"/>')
        if frac > 0:
            grid.append(f'<text x="{chart_x-8}" y="{gy+3:.1f}" text-anchor="end" class="mono" font-size="8.5" fill="{TEXT_MUTED}">{val}</text>')

    bars = []
    for i, m in enumerate(monthly):
        cnt = m["count"]
        month_num = int(m["ym"].split("-")[1])
        label = MONTH_NAMES[month_num - 1]
        bx = chart_x + 12 + i * slot_w
        bh = (cnt / max_val) * (chart_h - 8) if cnt > 0 else 2
        by = chart_y + chart_h - bh
        is_peak = cnt == max_val and cnt > 0
        fill = AMBER if is_peak else ("#B45309" if cnt >= 20 else ("#78350F" if cnt > 0 else "#1E2433"))
        cls = "bar-peak" if is_peak else ""
        cls_attr = f' class="{cls}"' if cls else ""
        bars.append(
            f'<rect{cls_attr} x="{bx}" y="{by:.1f}" '
            f'width="{bar_w}" height="{bh:.1f}" rx="3.5" fill="{fill}">'
            f'<title>{m["ym"]}: {cnt}</title></rect>'
        )
        if cnt > 0:
            bars.append(
                f'<text x="{bx + bar_w/2:.1f}" y="{by-5:.1f}" text-anchor="middle" class="mono" '
                f'font-size="9" font-weight="{"700" if is_peak else "500"}" fill="{AMBER_SOFT if is_peak else TEXT_DIM}">{cnt}</text>'
            )
        bars.append(
            f'<text x="{bx + bar_w/2:.1f}" y="{chart_y+chart_h+16}" text-anchor="middle" '
            f'class="mono" font-size="9" fill="{TEXT if is_peak else TEXT_MUTED}">{label}</text>'
        )

    # Right 2x2 KPI tiles
    busiest_dt = dt.date.fromisoformat(c["busiest_date"])
    busiest_lbl = f'{MONTH_NAMES[busiest_dt.month-1]} {busiest_dt.day}'
    kpis = [
        ("ACTIVE DAYS", f'{c["active_days"]}', "out of 365 days", CYAN),
        ("LONGEST STREAK", f'{c["longest_streak"]}d', "consecutive days", AMBER),
        ("CURRENT STREAK", f'{c["current_streak"]}d', "and counting", EMERALD),
        ("BUSIEST DAY", f'{c["busiest_count"]}', f"commits on {busiest_lbl}", CORAL),
    ]
    kpi_svg = []
    for idx, (lbl, big, sub, acc) in enumerate(kpis):
        col = idx % 2
        row = idx // 2
        kx = 602 + col * 172
        ky = 50 + row * 68
        kpi_svg.append(
            f"""
            <rect x="{kx}" y="{ky}" width="162" height="58" rx="9" fill="{SURFACE}" stroke="{BORDER}"/>
            <rect x="{kx}" y="{ky+12}" width="2.5" height="34" rx="1.2" fill="{acc}"/>
            <text x="{kx+13}" y="{ky+19}" class="mono" font-size="8.8" letter-spacing="0.9" fill="{TEXT_MUTED}">{lbl}</text>
            <text x="{kx+13}" y="{ky+43}" class="mono" font-size="22" font-weight="800" fill="{TEXT}">{big}</text>
            <text x="{kx+152}" y="{ky+42}" text-anchor="end" class="mono" font-size="8.5" fill="{TEXT_MUTED}">{esc(sub)}</text>
            """
        )

    body = f"""
      <rect x="0.5" y="0.5" width="959" height="193" rx="12" fill="{BG}" stroke="{BORDER}"/>
      <text x="24" y="30" class="mono" font-size="11" font-weight="700" letter-spacing="1.4" fill="{AMBER}">// MONTHLY CADENCE &amp; TELEMETRY</text>
      <text x="574" y="30" text-anchor="end" class="mono" font-size="9.5" fill="{TEXT_MUTED}">last 12 months</text>
      <line x1="24" y1="42" x2="574" y2="42" stroke="{BORDER}" stroke-dasharray="2 4"/>
      {"".join(grid)}
      {"".join(bars)}
      <line x1="588" y1="22" x2="588" y2="174" stroke="{BORDER}"/>
      {"".join(kpi_svg)}
    """
    return svg_wrap(960, 194, body, styles, title="Monthly Activity and Telemetry")


def render_stack() -> str:
    styles = f".mono {{ font-family: {MONO}; }}"
    rows = [
        ("LANGUAGES ", AMBER, ["Python", "Kotlin", "Swift", "TypeScript", "Java", "C", "SQL"]),
        ("AI / ML   ", CYAN, ["TensorFlow", "scikit-learn", "XGBoost", "SHAP", "ChromaDB", "Pandas", "NumPy"]),
        ("APP & WEB ", EMERALD, ["SwiftUI", "Jetpack Compose", "Flutter", "FastAPI", "Streamlit", "HTML / CSS"]),
        ("CLOUD/OPS ", CORAL, ["AWS", "Firebase", "Supabase", "GitHub Actions", "Docker", "Jenkins", "Git"]),
    ]

    content = []
    for r_idx, (cat, acc, items) in enumerate(rows):
        y = 66 + r_idx * 30
        content.append(
            f'<text x="26" y="{y+15}" class="mono" font-size="10.2" font-weight="700" letter-spacing="0.9" fill="{acc}">{esc(cat)}</text>'
        )
        px = 132.0
        for item in items:
            pw = max(44, len(item) * 6.5 + 26)
            content.append(
                f'<rect x="{px:.0f}" y="{y-1}" width="{pw:.0f}" height="22" rx="5" fill="{SURFACE}" stroke="{BORDER}"/>'
                f'<circle cx="{px+10:.0f}" cy="{y+10}" r="2.2" fill="{acc}" opacity="0.85"/>'
                f'<text x="{px+18:.0f}" y="{y+14}" class="mono" font-size="10.4" fill="{TEXT_DIM}">{esc(item)}</text>'
            )
            px += pw + 8

    body = f"""
      <rect x="0.5" y="0.5" width="959" height="191" rx="12" fill="{BG}" stroke="{BORDER}"/>
      <text x="24" y="30" class="mono" font-size="11" font-weight="700" letter-spacing="1.4" fill="{AMBER}">// TOOLKIT MATRIX</text>
      <text x="936" y="30" text-anchor="end" class="mono" font-size="9.5" fill="{TEXT_MUTED}">$ stack --list --verified</text>
      <line x1="24" y1="42" x2="936" y2="42" stroke="{BORDER}" stroke-dasharray="2 4"/>
      {"".join(content)}
    """
    return svg_wrap(960, 192, body, styles, title="Toolkit Matrix")


def render_section_work(data: dict) -> str:
    n = data["user"]["public_repos"]
    styles = f".mono {{ font-family: {MONO}; }}"
    body = f"""
      <text x="2" y="27" class="mono" font-size="11.5" font-weight="700" letter-spacing="1.6" fill="{AMBER}">// SELECTED WORK</text>
      <line x1="160" y1="23" x2="770" y2="23" stroke="{BORDER}" stroke-dasharray="3 4"/>
      <text x="958" y="27" text-anchor="end" class="mono" font-size="10.2" fill="{TEXT_MUTED}">6 featured  ·  {n} public repos ↗</text>
    """
    return svg_wrap(960, 40, body, styles, title="Selected Work")


def render_repo_card(repo: dict, col: int) -> str:
    """col in {0, 1, 2}: aligns left=0, right=960 flush with equal 12px gutters."""
    x_off = [0, 4, 8][col]
    name = repo["name"]
    lang = repo["language"] or "Code"
    stars = repo["stars"]
    lcol = LANG_COLORS.get(lang, TEXT_DIM)
    accent = REPO_ACCENTS.get(name, AMBER)
    tag = REPO_TAGS.get(name, "PROJECT")
    b1, b2 = REPO_BLURBS.get(name, (repo.get("description", "")[:42], repo.get("description", "")[42:84]))
    pushed = repo.get("pushed_at", "")

    styles = f".mono {{ font-family: {MONO}; }} .sans {{ font-family: {SANS}; }}"
    star_part = (
        f'<text x="{x_off+292}" y="125" text-anchor="end" class="mono" font-size="10.2" fill="{AMBER}">★ {stars}</text>'
        if stars > 0
        else f'<text x="{x_off+292}" y="125" text-anchor="end" class="mono" font-size="9.5" fill="{TEXT_MUTED}">↗ open</text>'
    )
    body = f"""
      <rect x="{x_off+0.5}" y="0.5" width="311" height="145" rx="12" fill="{SURFACE}" stroke="{BORDER}"/>
      <rect x="{x_off+18}" y="0.5" width="38" height="2.5" rx="1.2" fill="{accent}"/>
      <text x="{x_off+20}" y="27" class="mono" font-size="9.3" font-weight="700" letter-spacing="1.0" fill="{accent}">{esc(tag)}</text>
      <text x="{x_off+292}" y="27" text-anchor="end" class="mono" font-size="8.8" fill="#475569">{esc(pushed)}</text>

      <text x="{x_off+20}" y="53" class="mono" font-size="15" font-weight="700" fill="{TEXT}">{esc(name)}</text>
      <text x="{x_off+20}" y="77" class="sans" font-size="12" fill="{TEXT_DIM}">{esc(b1)}</text>
      <text x="{x_off+20}" y="95" class="sans" font-size="12" fill="{TEXT_DIM}">{esc(b2)}</text>

      <line x1="{x_off+20}" y1="109" x2="{x_off+292}" y2="109" stroke="{BORDER}" stroke-dasharray="2 3"/>
      <circle cx="{x_off+25}" cy="121.5" r="4" fill="{lcol}"/>
      <text x="{x_off+35}" y="125" class="mono" font-size="10" fill="{TEXT_DIM}">{esc(lang)}</text>
      {star_part}
    """
    return svg_wrap(320, 146, body, styles, title=f"{name} repository card")


def render_footer_bar(data: dict) -> str:
    updated = data.get("updated_at", "")
    styles = f".mono {{ font-family: {MONO}; }}"
    body = f"""
      <rect x="0.5" y="0.5" width="959" height="45" rx="10" fill="{SURFACE_ALT}" stroke="{BORDER}"/>
      <text x="20" y="27" class="mono" font-size="10.5" fill="{AMBER}">[◎]<tspan fill="{TEXT_MUTED}">  EOF  ·  auto-rendered via GitHub Actions (pure stdlib)  ·  last shutter {esc(updated)}</tspan></text>
      <text x="940" y="27" text-anchor="end" class="mono" font-size="10.2" fill="{EMERALD}">● exit 0</text>
    """
    return svg_wrap(960, 46, body, styles, title="Profile Footer")


def main() -> int:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    ascii_lines = ASCII_PATH.read_text(encoding="utf-8").splitlines()
    CARDS_DIR.mkdir(parents=True, exist_ok=True)

    (CARDS_DIR / "hero.svg").write_text(render_hero(data, ascii_lines), encoding="utf-8")
    (CARDS_DIR / "pillars.svg").write_text(render_pillars(), encoding="utf-8")
    (CARDS_DIR / "heatmap.svg").write_text(render_heatmap(data), encoding="utf-8")
    (CARDS_DIR / "activity.svg").write_text(render_activity(data), encoding="utf-8")
    (CARDS_DIR / "stack.svg").write_text(render_stack(), encoding="utf-8")
    (CARDS_DIR / "section-work.svg").write_text(render_section_work(data), encoding="utf-8")
    (CARDS_DIR / "footer-bar.svg").write_text(render_footer_bar(data), encoding="utf-8")

    for i, repo in enumerate(data["featured_repos"][:6]):
        col = i % 3
        fname = f"repo-{repo['name'].lower()}.svg"
        (CARDS_DIR / fname).write_text(render_repo_card(repo, col), encoding="utf-8")

    print(f"Rendered all cards into {CARDS_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
