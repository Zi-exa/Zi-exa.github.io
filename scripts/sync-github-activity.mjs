#!/usr/bin/env node
/**
 * Syncs @Zi-exa GitHub contribution heatmap & recent commit feed into ./activity.json.
 * Runs inside GitHub Actions (uses GITHUB_TOKEN / optional GH_ACTIVITY_TOKEN secret).
 * Never embeds or exposes any token into client-side assets.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const GH_USER = process.env.GH_USER || 'Zi-exa';
const TOKEN = process.env.GH_ACTIVITY_TOKEN || process.env.GITHUB_TOKEN || '';
const OUT_FILE = path.resolve(process.cwd(), 'activity.json');

const ghHeaders = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'zi-exa-portfolio-activity-sync',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
};

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  if (!res.ok) return null;
  return res.json();
}

async function fetchGraphqlContribs() {
  if (!TOKEN) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;
  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };
  const data = await fetchJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...ghHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: GH_USER } })
  });
  const weeks = data?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return null;
  const contribs = [];
  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      contribs.push({
        date: d.date,
        count: Number(d.contributionCount) || 0,
        level: levelMap[d.contributionLevel] ?? 0
      });
    }
  }
  return {
    contribs,
    reposCount: data?.data?.user?.repositories?.totalCount || null
  };
}

function parseEvents(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const e of raw) {
    if (e.public === false) continue;
    const repoName = (e.repo?.name || '').replace(`${GH_USER}/`, '') || 'repository';
    const url = `https://github.com/${e.repo?.name || GH_USER}`;
    const iso = e.created_at || new Date().toISOString();
    if (e.type === 'PushEvent') {
      const commits = e.payload?.commits || [];
      const count = e.payload?.size || commits.length || 1;
      const last = commits[commits.length - 1];
      const msg = (last?.message || '').split('\n')[0] || `Push ${count} commit ke ${repoName}`;
      const branch = (e.payload?.ref || 'refs/heads/main').replace('refs/heads/', '');
      const commitUrl = last?.sha ? `${url}/commit/${last.sha}` : url;
      out.push({ kind: 'push', repo: repoName, branch, count, msg, iso, url: commitUrl });
    } else if (e.type === 'CreateEvent') {
      const refType = e.payload?.ref_type || 'repository';
      const refName = e.payload?.ref ? ` (${e.payload.ref})` : '';
      out.push({ kind: 'repo', repo: repoName, branch: refType, count: 1, msg: `Membuat ${refType}${refName} di ${repoName}`, iso, url });
    } else if (e.type === 'ReleaseEvent') {
      const tag = e.payload?.release?.tag_name || 'v1.0';
      out.push({ kind: 'repo', repo: repoName, branch: tag, count: 1, msg: `Merilis versi ${tag} untuk ${repoName}`, iso, url });
    } else if (e.type === 'PullRequestEvent') {
      const title = e.payload?.pull_request?.title || `Pull Request pada ${repoName}`;
      out.push({ kind: 'repo', repo: repoName, branch: 'PR', count: 1, msg: `${e.payload?.action || 'update'} PR: ${title}`, iso, url });
    }
    if (out.length >= 12) break;
  }
  return out;
}

async function main() {
  const [gql, jogruber, rawEvents, rawRepos] = await Promise.all([
    fetchGraphqlContribs(),
    fetchJson(`https://github-contributions-api.jogruber.de/v4/${GH_USER}?y=last`),
    fetchJson(`https://api.github.com/users/${GH_USER}/events/public?per_page=25`, { headers: ghHeaders }),
    fetchJson(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=30&type=owner`, { headers: ghHeaders })
  ]);

  const contribs =
    (gql?.contribs?.length ? gql.contribs : null) ||
    (Array.isArray(jogruber?.contributions) && jogruber.contributions.length ? jogruber.contributions : null);

  let events = parseEvents(rawEvents);

  // Pull real latest commits per public repo (for both global feed and per-project detail modal)
  const publicRepos = Array.isArray(rawRepos) ? rawRepos.filter(r => !r.private) : [];
  const repoActivity = {};
  const freshCommits = [];

  await Promise.all(
    publicRepos.map(async (rp, idx) => {
      const commits = await fetchJson(
        `https://api.github.com/repos/${GH_USER}/${encodeURIComponent(rp.name)}/commits?per_page=6`,
        { headers: ghHeaders }
      );
      const branch = rp.default_branch || 'main';
      const parsedCommits = [];
      if (Array.isArray(commits)) {
        for (const cm of commits) {
          const msg = (cm.commit?.message || '').split('\n')[0] || `Commit pada ${rp.name}`;
          if (msg.includes('[skip ci]')) continue;
          const iso = cm.commit?.author?.date || cm.commit?.committer?.date || rp.pushed_at;
          const sha = cm.sha ? String(cm.sha).slice(0, 7) : '';
          const url = cm.html_url || rp.html_url;
          parsedCommits.push({ sha, msg, iso, url });
          if (idx < 3 && parsedCommits.length <= 3) {
            freshCommits.push({
              kind: 'push',
              repo: rp.name,
              branch,
              count: 1,
              msg,
              iso,
              url
            });
          }
          if (parsedCommits.length >= 4) break;
        }
      }
      repoActivity[rp.name] = {
        branch,
        pushedAt: rp.pushed_at || parsedCommits[0]?.iso || null,
        stars: Number(rp.stargazers_count) || 0,
        commits: parsedCommits
      };
    })
  );

  // Merge fresh commits + public events, sorted newest first and deduplicated
  const realCommitTimes = freshCommits.map(c => ({ repo: c.repo, ts: Date.parse(c.iso) || 0 }));
  const filteredEvents = events.filter(ev => {
    if (!ev || !ev.iso) return false;
    const isGenericPush = /^Push \d+ commit ke /.test(ev.msg || '');
    if (!isGenericPush) return true;
    const t = Date.parse(ev.iso) || 0;
    return !realCommitTimes.some(rc => rc.repo === ev.repo && Math.abs(rc.ts - t) < 10 * 60 * 1000);
  });

  const combined = [...freshCommits, ...filteredEvents]
    .filter(ev => ev && ev.iso)
    .sort((a, b) => Date.parse(b.iso) - Date.parse(a.iso));

  const seen = new Set();
  const deduped = [];
  for (const ev of combined) {
    const key = `${ev.repo}:${ev.msg}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(ev);
    if (deduped.length >= 12) break;
  }

  let existing = null;
  try {
    existing = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
  } catch (_) {}

  const mergedRepoActivity = Object.keys(repoActivity).length
    ? repoActivity
    : (existing?.repoActivity || {});

  const payload = {
    user: GH_USER,
    generatedAt: new Date().toISOString(),
    reposCount: gql?.reposCount || publicRepos.length || existing?.reposCount || 12,
    contribs: contribs || existing?.contribs || [],
    events: deduped.length ? deduped : (existing?.events || []),
    repoActivity: mergedRepoActivity
  };

  // Preserve previous generatedAt if actual data did not change (avoids noisy git commits)
  if (existing) {
    const prevCmp = JSON.stringify({
      reposCount: existing.reposCount,
      contribs: existing.contribs,
      events: existing.events,
      repoActivity: existing.repoActivity || {}
    });
    const nextCmp = JSON.stringify({
      reposCount: payload.reposCount,
      contribs: payload.contribs,
      events: payload.events,
      repoActivity: payload.repoActivity
    });
    if (prevCmp === nextCmp) {
      console.log('No GitHub activity changes detected; keeping existing activity.json.');
      return;
    }
  }

  await fs.writeFile(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Updated activity.json (${payload.contribs.length} days, ${payload.events.length} events, ${Object.keys(payload.repoActivity).length} repos).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
