# Pioneer Loop — deploy handoff (2026-12-13)
Ready for parent browser deploy. Sethman approved: push live, upgrade slowly later.

- Suggested GitHub repo: CrypJoHub/pioneer-loop (public)
- Vercel: import repo, Framework Preset = Other, Root = ./ , no build command.
  vercel.json already sets outputDirectory=public + headers/cache.
- Env (optional, later): PI_API_KEY from Pi Developer Portal. Required for live testnet payments; /api/health reports piKeyConfigured.
- Upload/include: public/**, api/**, server.js, package.json, README.md, vercel.json, .gitignore, .vercelignore, .env.example, DEPLOY.md
- Exclude: shots/ (54MB), index-*-backup.html, logo-recommendations.html (already in .gitignore/.vercelignore)
- Verified locally: node server home/logo/smooth 200; api syntax ok; health handler 200.
- After deploy verify: / loads, /logo.svg, /api/health ok:true. Then register URL in Pi Developer Portal (sandbox) — separate step, needs Sethman Pi Browser approval if prompted.

## Responsive pass 2026-12-13 (ready to push)
Changed: public/responsive.css (new), public/index.html (viewport-fit/theme-color + stylesheet link).
Verified 280/360/390/844x390/768/1024/1280/1440/2560/3440: zero horizontal overflow, nav visible all sizes, no page errors.
Push: upload those 2 files to CrypJoHub/pioneer-loop (public/), Vercel auto-deploys; verify https://pioneer-loop.vercel.app/responsive.css 200.

## Data upgrade 2026-12-14 (ready to push, sample approved pending)
New: public/loop-data.js + loop-data.css (task creation, leaderboard,
notifications bell/drawer, localStorage + /api/loop sync, real streak),
public/phone.css (realistic hero phone), api/loop.js + api/_store.js
(profiles/tasks/leaderboard/notifications), server.js /api/loop + health.
Changed: public/index.html (2 stylesheet links + loop-data.js script only).
Durable server data: set KV_REST_API_URL + KV_REST_API_TOKEN in Vercel
(Vercel KV / Upstash) — without it server store is warm-instance memory and
device localStorage remains the durable copy. PI_API_KEY still pending.
Push: upload public/{index.html,loop-data.js,loop-data.css,phone.css},
api/{loop.js,_store.js}, server.js, .env.example, DEPLOY.md, README.md.
Verify live: / loads, /api/loop returns leaderboard, /api/health ok:true.

## Iconly main site 2026-12-15 (ready to push, NOT deployed)
Mock promoted to main: public/{index,earn,trade,rise,profile}.html (Iconly
award UI, bottom dock Home/Earn/Trade/Rise/Profile, main header/logo/sign-in,
live Pi ticker, physics vault, Pioneer current, finale) + public/app.js
(real Pi auth server-verified via /api/me, Pi payments escrow/stake,
A2U payout pending-settlement honest, tasks/custom tasks, quests, claims,
leaderboard via /api/loop, notifications, profile/activity; browse freely
signed-out, main features prompt sign-in, no demo). Old single-page assets
moved to public-pre-iconly-main-backup/ (not deployed).
server.js: cleanUrls parity (/earn etc).
Verified: Playwright signed-out all 5 pages + ticker + prompts; signed-in
(mocked Pi SDK/API) task/custom-task/escrow/stake/quest/claim/leaderboard/
profile — ALL PASS, zero page errors/overflow.
Push: upload public/{index,earn,trade,rise,profile}.html, public/app.js,
public/logo.svg, server.js, DEPLOY.md to CrypJoHub/pioneer-loop; Vercel
auto-deploys. Verify live /, /earn, /trade, /rise, /profile, /app.js,
/api/health. Note: deleting old public assets on GitHub is optional cleanup.

Sync audit deploy: also upload api/loop.js, api/_store.js, api/_cors.js,
api/me.js, api/health.js, api/_pi.js, api/payments/complete.js,
api/payments/a2u.js and server.js. Mock/clean-domain zip now includes
app.js (same signed-in flows, API base pioneer-loop-main.vercel.app).
