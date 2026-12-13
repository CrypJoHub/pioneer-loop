# Pioneer Loop — deploy handoff (2026-12-13)
Ready for parent browser deploy. Sethman approved: push live, upgrade slowly later.

- Suggested GitHub repo: CrypJoHub/pioneer-loop (public)
- Vercel: import repo, Framework Preset = Other, Root = ./ , no build command.
  vercel.json already sets outputDirectory=public + headers/cache.
- Env (optional, later): PI_API_KEY from Pi Developer Portal. Without it demo mode; /api/health reports piKeyConfigured:false.
- Upload/include: public/**, api/**, server.js, package.json, README.md, vercel.json, .gitignore, .vercelignore, .env.example, DEPLOY.md
- Exclude: shots/ (54MB), index-*-backup.html, logo-recommendations.html (already in .gitignore/.vercelignore)
- Verified locally: node server home/logo/smooth 200; api syntax ok; health handler 200.
- After deploy verify: / loads, /logo.svg, /api/health ok:true. Then register URL in Pi Developer Portal (sandbox) — separate step, needs Sethman Pi Browser approval if prompted.
