import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await fs.readFile(path.join(__dirname, "config.json"), "utf8"));
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const username = config.username;
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let cur = 0, curStart = null;
  let longest = 0, longestStart = null, longestEnd = null;
  for (const d of sorted) {
    if (d.count > 0) {
      if (cur === 0) curStart = d.date;
      cur++;
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = d.date;
      }
    } else {
      cur = 0;
      curStart = null;
    }
  }
  let current = 0, currentStart = null, currentEnd = null;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].count === 0) idx--;
  if (idx >= 0 && sorted[idx].count > 0) {
    currentEnd = sorted[idx].date;
    while (idx >= 0 && sorted[idx].count > 0) {
      currentStart = sorted[idx].date;
      current++;
      idx--;
    }
  }
  return {
    currentStreak: { length: current, start: currentStart, end: currentEnd },
    longestStreak: { length: longest, start: longestStart, end: longestEnd },
  };
}

async function fetchGraphQL() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        followers { totalCount }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
        pullRequests(states: [OPEN, MERGED, CLOSED]) { totalCount }
        issues(states: [OPEN, CLOSED]) { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });

  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));

  const u = json.data.user;
  const levelMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: levelMap[d.contributionLevel] ?? 0,
    }))
  );

  const langTotals = new Map();
  let stars = 0;
  for (const repo of u.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const edge of repo.languages.edges) {
      const prev = langTotals.get(edge.node.name) || { size: 0, color: edge.node.color };
      prev.size += edge.size;
      langTotals.set(edge.node.name, prev);
    }
  }
  const languages = [...langTotals.entries()]
    .map(([name, info]) => ({ name, size: info.size, color: info.color }))
    .sort((a, b) => b.size - a.size);

  const streaks = computeStreaks(days);
  return {
    source: "graphql",
    updatedAt: new Date().toISOString().slice(0, 10),
    stats: {
      commits:
        u.contributionsCollection.totalCommitContributions +
        u.contributionsCollection.restrictedContributionsCount,
      prs: u.pullRequests.totalCount,
      issues: u.issues.totalCount,
      stars,
      repos: u.repositories.totalCount,
      followers: u.followers.totalCount,
    },
    calendar: {
      total: u.contributionsCollection.contributionCalendar.totalContributions,
      days,
      ...streaks,
    },
    languages,
  };
}

async function fetchPublicFallback() {
  // Fetch public contribution HTML + public REST repos (no token required!)
  const [contribRes, userRes, reposRes] = await Promise.all([
    fetch(`https://github.com/users/${username}/contributions`, {
      headers: { "User-Agent": `${username}-profile-cards` },
    }),
    fetch(`https://api.github.com/users/${username}`, {
      headers: { "User-Agent": `${username}-profile-cards` },
    }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
      headers: { "User-Agent": `${username}-profile-cards` },
    }),
  ]);
  if (!contribRes.ok || !userRes.ok || !reposRes.ok) {
    throw new Error(`Public fetch HTTP ${contribRes.status}/${userRes.status}/${reposRes.status}`);
  }
  const html = await contribRes.text();
  const user = await userRes.json();
  const repos = (await reposRes.json()).filter((r) => !r.fork);

  const tdRe = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="(\d)"/g;
  const tdRe2 = /id="(contribution-day-component-[^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g;
  const tips = new Map();
  const tipRe = /for="(contribution-day-component-[^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let m;
  while ((m = tipRe.exec(html))) {
    const clean = m[2].replace(/<[^>]+>/g, "").trim();
    const cm = clean.match(/^(\d+|No)\s+contribution/);
    tips.set(m[1], !cm || cm[1] === "No" ? 0 : Number(cm[1]));
  }
  let days = [];
  while ((m = tdRe.exec(html))) {
    days.push({ date: m[1], count: tips.get(m[2]) ?? 0, level: Number(m[3]) });
  }
  if (!days.length) {
    while ((m = tdRe2.exec(html))) {
      days.push({ date: m[2], count: tips.get(m[1]) ?? 0, level: Number(m[3]) });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const total = days.reduce((s, d) => s + d.count, 0);

  const stars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const langTotals = new Map();
  // Aggregate exact language bytes for top non-fork repos
  await Promise.all(
    repos.slice(0, 18).map(async (r) => {
      try {
        const lr = await fetch(r.languages_url, {
          headers: { "User-Agent": `${username}-profile-cards` },
        });
        if (!lr.ok) return;
        const data = await lr.json();
        for (const [k, v] of Object.entries(data)) {
          langTotals.set(k, (langTotals.get(k) || 0) + Number(v));
        }
      } catch {
        // ignore single repo failure
      }
    })
  );
  const languages = [...langTotals.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size);

  const streaks = computeStreaks(days);
  return {
    source: "public",
    updatedAt: new Date().toISOString().slice(0, 10),
    stats: {
      commits: total,
      prs: 0,
      issues: 0,
      stars,
      repos: repos.length,
      followers: user.followers || 0,
    },
    calendar: {
      total,
      days,
      ...streaks,
    },
    languages,
  };
}

try {
  let result;
  if (token) {
    console.log("Fetching via GitHub GraphQL API...");
    result = await fetchGraphQL();
  } else if (process.env.ALLOW_PUBLIC_FETCH === "1") {
    console.log("No GITHUB_TOKEN; fetching public GitHub contribution & repo stats...");
    result = await fetchPublicFallback();
  } else {
    console.log("No GITHUB_TOKEN set — skipping fetch (render.mjs will use cached/sample data).");
    process.exit(0);
  }
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(result, null, 2), "utf8");
  console.log(
    `Saved ${outPath} (${result.source}): ${result.calendar.total} contributions, ` +
      `${result.stats.repos} repos, ${result.stats.stars} stars, ${result.languages.length} langs.`
  );
} catch (err) {
  console.error("Fetch failed:", err.message);
  process.exit(1);
}
