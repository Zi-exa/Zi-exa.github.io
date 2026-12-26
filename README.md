# ZxiruL (`@Zi-exa`) — Portfolio

Material 3 Expressive Software Engineering portfolio featuring desktop widgets, dynamic color palettes with synced wallpapers, interactive terminal profile, project showcase, and live GitHub activity tracking.

## Live Site
Hosted via GitHub Pages at **https://zi-exa.github.io**.

## Automated GitHub Activity Sync
- Frontend fetches live public GitHub data directly in the browser and also loads [`activity.json`](./activity.json) as an instant, rate-limit-free feed.
- [`.github/workflows/sync-activity.yml`](./.github/workflows/sync-activity.yml) runs [`scripts/sync-github-activity.mjs`](./scripts/sync-github-activity.mjs) every 30 minutes (or manually via **Actions → Sync GitHub Activity → Run workflow**) using server-side `GITHUB_TOKEN` — no personal tokens are ever embedded in client-side files.
- *(Optional)* To include private contribution counts in the 365-day heatmap, add a fine-grained read-only GitHub secret named `GH_ACTIVITY_TOKEN` under **Settings → Secrets and variables → Actions**.
