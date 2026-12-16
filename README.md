# Pioneer Loop — Earn. Trade. Rise.

**Live:** https://pioneer-loop.vercel.app

Pi Next Hackathon entry. One app, three journey stages, with Reputation
XP + staked Pi carrying through every layer — not three disconnected tabs.

Most Pi apps ask Pioneers to show up once. Pioneer Loop gives them a
reason to show up every day, and a ladder to climb when they do:

1. **Earn** — daily micro-tasks and beta quests (data labelling, app
   testing, translation, review) paying Pi and Reputation XP.
2. **Trade** — escrow-backed P2P gigs hiring proven Earn workers;
   staking Pi boosts trust and unlocks higher-value, stake-gated gigs.
3. **Rise** — ecosystem pre-launchpad: XP + staked Pi become whitelist
   weight for campaign spots and early allocations.

Browse freely signed-out — tasks, gigs, campaigns and the leaderboard
are all visible. Claiming, staking, escrow and payouts require Pi
sign-in when used. No demo mode, no demo balances: everything runs
live on Pi testnet.

## Design

Pi Dark system: dark-violet rounded cards contained on a light-grey
ground (gaps visible between, above and beneath cards, same rounded
card form on all sides), gold CTAs, fuller padded inner cards, bare
readable text with no pill covers, blended Inter/system fonts with
monospace kickers, static bottom navigation
(Home / Earn / Trade / Rise / Profile), loading animation only on
first load/refresh, and a live Pi price ticker.

## Pi integration

- Pi SDK: `Pi.authenticate(['username', 'payments', 'wallet_address'])`
  and `Pi.createPayment` with server approval/completion.
- Serverless API: `/api/me`, `/api/loop`, `/api/health`,
  `/api/payments/approve`, `/api/payments/complete`,
  `/api/payments/a2u` against the Pi Platform API.
- Sign-in is verified server-side; sessions restore across pages and
  sign-out is username-tap → Sign out.
- Durable per-user store synced across devices: profile, XP, stake,
  escrow, activity (real actions only), notifications (shown only
  when something new is published in Earn/Trade/Rise), leaderboard.
- User-to-app payments fund stake and escrow on Pi testnet;
  app-to-user payments are created for task rewards.

## Honest status / limitations

- Task payouts create the app-to-user payment, but the balance credits
  only on app-wallet settlement. Until app-wallet signing is
  configured, rewards are shown as **pending settlement** and are
  never credited early.
- Escrow funding is a real Pi testnet payment to the app wallet;
  release is tracked in-app while the seller payout path is completed.
- Gig and launchpad listings are curated catalogue content at this
  stage, not yet a fully open marketplace.

## Run locally

```bash
node server.js        # http://localhost:3000
```

Requires Node 18+. For live Pi testnet payments, set `PI_API_KEY`
(from the Pi Developer Portal) in your environment — never commit it.
Durable storage uses Vercel KV / Upstash environment variables when
present.

## Deploy

Vercel, framework preset "Other", root directory = repo root.
`vercel.json` serves `public/` with clean URLs; the Pi Platform API
runs as serverless functions in `api/`. Set `PI_API_KEY` and the KV
environment variables in the Vercel project settings.

## Layout

- `public/` — Home / Earn / Trade / Rise / Profile pages, shared
  `app.js`, `logo.svg`, Pi domain `validation-key.txt`
- `api/` — serverless endpoints (auth, loop sync, health, payments)
- `server.js` — zero-dependency local Node server
