# Pioneer Loop — Earn. Trade. Rise.

Pi Next Hackathon 2026 entry. All three ideas as one user journey, three
layers, with Reputation XP + staked Pi carrying through:

1. **Layer 1 — Daily micro-tasks & beta quests (the retention engine).**
   Quick 30-second tasks: labeling datasets, testing new Pi Next hackathon
   apps, translating UI strings, reviewing community listings, plus RLHF
   ranking, image tagging, local-language transcription, and sentiment
   checks. Drives daily active usage (what the Community Engagement Award
   judges) and lets KYC-verified Pioneers earn both Pi (app-to-user
   micro-payouts, consensus-checked) and Reputation XP.
2. **Layer 2 — Escrow-backed P2P services (the high-utility engine).**
   When users or projects need bigger work — a logo, a smart contract,
   local delivery/errands — they hire top-rated workers from Layer 1 using
   escrow-locked Pi, released on milestone approval or in-person QR scan,
   with disputes going to staked community arbitrators. Casual task-doers
   become verified freelancers: staking Pi (App-Specific Staking API)
   boosts profile trust and unlocks higher-value, stake-gated gigs.
3. **Layer 3 — Ecosystem pre-launchpad & reputation vault (the growth
   engine).** Projects preparing for Pi's Q1 2027 Launchpad, DEX, and AMM
   list pre-launch campaigns here. Instead of paying upfront cash, they
   fund micro-task/beta-testing bounties in Pi or future utility tokens.
   Pioneers use the Reputation XP + staked Pi earned in Layers 1–2 to
   claim guaranteed whitelist spots and early token allocations.
   Whitelist weight = XP + staked Pi, shown live in the vault.

## Design
Iconly system (2026-12-15, promoted from mock to main): light-grey ground,
huge white rounded cards, orange pill CTAs, dark dashboard/vault cards,
bottom dock navigation (Home / Earn / Trade / Rise / Profile), main-site
liquid-glass header with Tri-Arc logo + Sign in with Pi, live Pi price
ticker, WebGL aurora + iridescent loop hero, physics coin vault, generative
Pioneer current, award-level motion (3D tilt, magnetic buttons, scroll
choreography). Five pages: index / earn / trade / rise / profile, shared
app.js wiring real Pi testnet flows. Browse freely signed-out; main
features prompt Pi sign-in; no demo balances. Reduced-motion respected.

## Pi integration
- Pi SDK (`sdk.minepi.com/pi-sdk.js`): `Pi.authenticate(['username','payments'])`,
  `Pi.createPayment` with server approval/completion callbacks.
- Server (`server.js`, zero-dependency Node): `/api/payments/approve`,
  `/api/payments/complete`, `/api/payments/a2u`, `/api/me` against
  `api.minepi.com/v2`. Set `PI_API_KEY` from the Pi Developer Portal.
- Live Pi testnet only (`sandbox:true`): the whole app sits behind a Pi
  Pi sign-in (verified server-side via `/api/me`) required only to use
  main features (earn/stake/escrow/claim); browsing is open. No demo
  mode, no demo balances — outside Pi Browser features prompt to open
  the app there to sign in.

## Run
```
node server.js        # http://localhost:3000
```
Deploy target: SoloHost / any Node host. Register the app + sandbox URL in
the Pi Developer Portal, flip `sandbox:false` in `public/index.html` after
mainnet approval.

## Status
Browse-open, sign-in-to-use live testnet journey; U2A payments (stake/escrow) wired to
Pi SDK + server approval/completion. Task payouts create the A2U payment
but balance credits only on app-wallet settlement (signing step pending).

## Design (award build, 2026-12-13)
Bright fluid system, no restraint: preloader π ring, custom cursor, floating glass nav with sliding pill,
3D particle torus-knot "loop" (1,750 points, canvas, mouse+scroll reactive, color-cycling coral→teal→violet),
drifting π glyphs, aurora ken-burns, giant stacked EARN/TRADE(outline)/RISE with blur-rotate line reveals,
live phone mockup with parallax glass cards breaking its boundary, journey rail that fills on scroll,
outlined marquee that skews with scroll velocity, ghost numerals parallax per layer, magnetic buttons with
liquid shine, 3D tilt + spotlight + glare cards, toasts, drawn checkmark consensus, π confetti.
Scroll choreography: hero copy drifts/blurs/scales out, loop zooms+rotates, phone counter-rotates.
Vanilla JS/CSS/canvas, no CDN — Pi Browser safe. Reduced-motion respected. Previous builds backed up
(index-ledger-backup.html, index-fluid-backup.html).

## Design (MAX build, 2026-12-13 — everything installed, no holding back)
Real libraries vendored from `~/workspace/tools` into `public/vendor/` (no CDN):
- **Three.js r187** (`public/max-three.js`): iridescent physical torus-knot Loop
  (clearcoat + iridescence + sheen), wireframe ghost shell, 42 instanced gold π
  coins orbiting, 3,200-point custom-shader particle galaxy, glass shards,
  orbiting rings, 3 coloured point lights; scroll morphs colour coral→teal→violet
  and dollies the camera; pointer parallax.
- **Raw GLSL WebGL shader sky** (`public/max.js`): fbm domain-warped aurora in
  coral/sun/teal/violet/pink behind the whole page, pointer ripple, scroll-reactive.
- **Anime.js v5**: kinetic split-letter EARN/TRADE/RISE with elastic stagger +
  hover wave, floating-card loops, stage-card entrance timeline.
- **Matter.js**: physics vault in Layer 3 — draggable/throwable π coins that
  stack; every payout/stake/claim in the app drops a coin in.
- **D3 v7**: live reputation gauge (whitelist weight arc + XP/stake/completion
  bars) updating from real app state.
- **p5.js** (lazy-loaded): generative flow-field "Pioneer current" in Layer 1,
  pointer-repelled particles.
- Plus: holographic conic card borders, gradient-animated section headings,
  cursor π trail, WebAudio payout chime with mute toggle, giant-π finale.
- Server now serves correct MIME types (ES modules need text/javascript).
- Verified headless Chromium over HTTP: Three.js ready, zero page errors,
  zero horizontal overflow desktop + mobile, beta quest → +0.30 π/+35 XP,
  escrow hire→release, vault coins stack (11–14), D3 gauge live.
  Note: Pi SDK script itself needs network (tunnel-blocked in sandbox; demo
  mode verified, real auth in Pi Browser unchanged).
- Previous award build backed up at index-award-backup.html.

## Smooth build + Logo 02 Tri-Arc (2026-12-13)
Logo 02 Tri-Arc Loop applied: nav mark (arcs rotate 26s, faster on hover),
loader mark, favicon/apple-touch (`public/logo.svg`). Coral Earn / teal Trade /
violet Rise arcs orbit π.
60fps pass (`public/smooth.css` + `public/smooth.js`, loaded last):
transform/opacity-only motion, no transition:all, bars/progress/nav-pill via
scaleX/translate, click ripple + squash-spring on every control, magnetic/tilt
rAF-throttled with cached rects, frame-rate-independent lerps, re-renders never
replay card entrances, backdrop-blur only on small pills (was the #1 frame
killer), grain removed, shader 3-octave at 0.42 scale, Three DPR/geometry/
particles trimmed, Matter/p5 pause offscreen, D3 updates on change only.
FPS watchdog (`window.__smoothStats`) sheds tiers lowfx→minfx (stops shader/
2D/Three) on weak devices instead of janking, recovers when headroom returns.
Measured headless Chromium + SwiftShader (software GL, 1.5 CPU — worst case):
hero idle 0.5 → 45 fps avg, median frame 16.7ms; scroll 45 fps avg. Real GPU
devices have far more headroom. Function verified: beta quest +0.30 π/+35 XP,
escrow hire, zero overflow desktop+mobile.

## Deploy (Vercel)
Framework preset: Other. Root directory: repo root. `vercel.json` sets
output directory `public/`; Pi Platform API runs as serverless functions
in `api/` (`/api/health`, `/api/me`, `/api/payments/approve|complete|a2u`).
Env var `PI_API_KEY` (Pi Developer Portal) — required for live testnet
payments; sign-in verification uses the user's Pi access token. `shots/` and backup HTML are git/vercel-ignored.

## Data layer (2026-12-14)
- **Persistence:** profile/tasks/notifications in localStorage, synced to
  `POST /api/loop` (profile sync, community tasks, notifications,
  leaderboard). Server store is durable with Vercel KV / Upstash env
  (`KV_REST_API_URL`/`KV_REST_API_TOKEN`); local `node server.js` persists
  to `data/loop-db.json` (gitignored).
- **Task creation:** Layer 1 "Post a task for Pioneers" form — title, type,
  language, π reward, XP, question, 2–4 options; publishes into the grid,
  playable through the same consensus flow, synced to the server.
- **Leaderboard:** whitelist weight (XP + staked π × 50), real signed-in
  Pioneers only (no seeded/demo rows), your row highlighted.
- **Notifications:** header bell + unread badge + glass drawer; payouts,
  escrow, quests, whitelist, stake and auth events land there, persisted
  locally and server-side, mark-read on open.
- **Realistic phone:** titanium bezel, side buttons, Dynamic Island camera,
  glass reflections, home indicator, layered shadows (`public/phone.css`).

### Signed-in sync (2026-12-15 audit)
Per-user local state (`ploop:v3:<uid>`), auto Pi sign-in in Pi Browser on
each page, and full profile restore from `GET /api/loop`: balance, pending
payouts, XP/tier, streak, weekly goal, done tasks, escrow, quests, claims,
activity and notifications. `/api/loop` sync merges by ID (never erases on
empty/cross-device sync), derives XP from completed tasks/quests/releases,
stake/escrow from completed Pi payment records, and balance only from
settled app-to-user payouts (pending shown separately, never credited).
Clean domain `pioneer-loop.vercel.app` calls the API on
`pioneer-loop-main.vercel.app` (CORS allowlisted). Durable cross-device
storage still needs Vercel KV/Upstash env vars; without them the server
store is warm-instance memory.
