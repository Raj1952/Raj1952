#!/usr/bin/env python3
"""Fetch real GitHub contribution & repository data for Raj1952 (stdlib only, no auth)."""
from __future__ import annotations

import collections
import datetime as dt
import html
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

USERNAME = "Raj1952"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "github_data.json"

FEATURED_REPOS = [
    "CareCircle-iOS",
    "CareCircle-Android",
    "WorldCup26",
    "Locality",
    "XCropStress",
    "slipvault",
]

HEADERS = {
    "User-Agent": "Raj1952-profile-renderer/1.0",
    "Accept": "text/html,application/vnd.github+json",
}


def http_get(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def parse_contributions(raw_html: str) -> dict:
    tds = re.findall(
        r'<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="(\d)"',
        raw_html,
    )
    if not tds:
        tds = re.findall(
            r'id="(contribution-day-component-[^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"',
            raw_html,
        )
        tds = [(d, i, l) for i, d, l in tds]

    tooltips: dict[str, int] = {}
    for m in re.finditer(
        r'for="(contribution-day-component-[^"]+)"[^>]*>(.*?)</tool-tip>',
        raw_html,
        re.S,
    ):
        txt = html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip()
        cm = re.match(r"(\d+|No)\s+contribution", txt)
        tooltips[m.group(1)] = 0 if (not cm or cm.group(1) == "No") else int(cm.group(1))

    days = [
        {"date": d, "count": tooltips.get(cid, 0), "level": int(lvl)}
        for d, cid, lvl in sorted(tds)
    ]
    if not days:
        raise ValueError("No contribution cells found in GitHub HTML")

    total = sum(d["count"] for d in days)
    active_days = sum(1 for d in days if d["count"] > 0)
    busiest = max(days, key=lambda d: d["count"])

    cur = longest = 0
    for d in days:
        if d["count"] > 0:
            cur += 1
            longest = max(longest, cur)
        else:
            cur = 0

    current_streak = 0
    idx = len(days) - 1
    if idx >= 0 and days[idx]["count"] == 0:
        idx -= 1
    while idx >= 0 and days[idx]["count"] > 0:
        current_streak += 1
        idx -= 1

    by_month: dict[str, int] = collections.OrderedDict()
    for d in days:
        ym = d["date"][:7]
        by_month[ym] = by_month.get(ym, 0) + d["count"]
    # Keep the last 12 months
    monthly_items = list(by_month.items())[-12:]

    return {
        "total": total,
        "active_days": active_days,
        "longest_streak": longest,
        "current_streak": current_streak,
        "busiest_date": busiest["date"],
        "busiest_count": busiest["count"],
        "range_start": days[0]["date"],
        "range_end": days[-1]["date"],
        "monthly": [{"ym": ym, "count": cnt} for ym, cnt in monthly_items],
        "days": days,
    }


def fetch_repos_and_user() -> tuple[dict, list[dict]]:
    user_raw = json.loads(http_get(f"https://api.github.com/users/{USERNAME}"))
    repos_raw = json.loads(
        http_get(f"https://api.github.com/users/{USERNAME}/repos?sort=updated&per_page=100")
    )
    user = {
        "login": user_raw.get("login", USERNAME),
        "name": user_raw.get("name") or "Rajvardhan Jagtap",
        "location": user_raw.get("location") or "India",
        "public_repos": user_raw.get("public_repos", 0),
        "followers": user_raw.get("followers", 0),
        "following": user_raw.get("following", 0),
    }
    by_name = {r["name"]: r for r in repos_raw if isinstance(r, dict) and "name" in r}
    repos = []
    for name in FEATURED_REPOS:
        r = by_name.get(name, {})
        repos.append(
            {
                "name": name,
                "url": r.get("html_url") or f"https://github.com/{USERNAME}/{name}",
                "language": r.get("language") or "",
                "stars": r.get("stargazers_count", 0),
                "forks": r.get("forks_count", 0),
                "description": (r.get("description") or "").strip(),
                "pushed_at": (r.get("pushed_at") or "")[:10],
            }
        )
    return user, repos


def main() -> int:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    existing: dict = {}
    if OUT.exists():
        try:
            existing = json.loads(OUT.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    data = dict(existing)
    data["updated_at"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")

    try:
        contrib_html = http_get(f"https://github.com/users/{USERNAME}/contributions")
        data["contributions"] = parse_contributions(contrib_html)
        print(
            f"Contributions OK: {data['contributions']['total']} total, "
            f"{len(data['contributions']['days'])} days"
        )
    except Exception as exc:
        print(f"WARN: contribution fetch failed ({exc}); keeping cached data", file=sys.stderr)
        if "contributions" not in data:
            return 1

    try:
        user, repos = fetch_repos_and_user()
        data["user"] = user
        data["featured_repos"] = repos
        print(f"GitHub API OK: {user['public_repos']} public repos, {len(repos)} featured")
    except Exception as exc:
        print(f"WARN: GitHub API fetch failed ({exc}); keeping cached data", file=sys.stderr)
        if "user" not in data or "featured_repos" not in data:
            return 1

    OUT.write_text(json.dumps(data, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
