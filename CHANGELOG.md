# Changelog

## [3.7.3] - 2026-12-10 - Air-Gap Map

### Public site
- The share card prints v3.7.3. The JPEG on the site still said v3.7.1.
- The FAQ asks what ships with Air-Gap Map. It no longer says Command Nexus 3.6.
- The security policy lists 3.7.x as a supported line.
- The architecture diagram stamp matches v3.7.3.
- The demo map and the quick-action bar expose their names to assistive tech. Dismiss controls use a lighter slate so the mark clears contrast on the dark background.
- The wrangler dev dependency no longer pulls the vulnerable `ws` release. The core engine still has zero npm dependencies.

### Behavior
- Command Nexus map behavior is unchanged from 3.7.2.

## [Unreleased] - Hub gateway, live stream, and restore

No version bump. Map behavior stays 3.7.2 Air-Gap Map.

### Public gateway
- The hub gateway requires the caller's `Authorization` bearer on forwarded requests. It compares that value with the configured gateway token and does not add a token of its own.
- `OPTIONS` is answered on the gateway. `GET /taxii2/` is the only read forwarded without a bearer. Backup paths and download paths are not in that set.
- Cookies are removed before a request is forwarded.
- `GET /api/events/stream` uses the same bearer. The upstream body is returned unread so the stream is not buffered in the gateway.

### Command Nexus live stream
- The dashboard reads `/api/events/stream` with `fetch`. The caller sends `Authorization`. The token is not placed in the URL.
- The last event id is stored and sent as `Last-Event-ID` on the next connect.

### Token rotation
- Rotate by choosing a new hub token, storing it only in local config or the environment, and setting that same value on the gateway. Then replace the browser copy and reload.
- Keep the token out of git, URLs, and tickets.

### Restore
- Restore copies only listed operator settings from a well-formed backup.
- Credentials, plugins, endpoints, hosts, and ports stay as they are on the current install.
- A narrative world id is copied only when it matches the accepted id form. Otherwise the current id stays.
- Input that is not the expected backup object is rejected and does not write.

## [3.7.2] - 2026-10-11 - Card refresh

Architecture infographic and public stamps print 3.7.2.
Behavior is unchanged from 3.7.1 Air-Gap Map.

## [3.7.1] - 2026-09-22 - Air-Gap Map

### Canvas fallback
- Pointer drag orbits the 2D map with the same theta/phi/radius law as the WebGL map. Wheel zoom stays between 6 and 28. A short press still selects. Idle spin stays off when orbit is paused or the user prefers reduced motion.
- Share card, architecture infographic, landing, and hub preview cite v3.7.1.

## [3.7.0] - 2026-09-17 - Air-Gap Map

### Quiet Probe
- Version lockstep to **3.7.0**. Infographic title no longer cites Crystal Nexus 3.3.7.
- Air-Gap Map stays current. No new plane.

### Hub map (no CDN)
- Hub serves `/vendor/` and `/fonts/` so Air-Gap Map loads Three.js r160 locally.
- Canvas 2D fallback pans on focusThreat / focusNode, draws plane shells, honors pause/resize.
- Deleted unused `packages/hub-ui/public/assets/nexus-3d.js`.
- Landing install copy and docs no longer prescribe a Three.js CDN. Tauri CSP drops jsdelivr.

### Docs / AEO honesty
- Hub preview badge and GitHub Release title template use Air-Gap Map.

## [Unreleased] - Post-deploy SEO env hardening

### Docs / AEO honesty (no version bump)
- Hub preview badge and GitHub Release title template now use Air-Gap Map (were still Crystal Seal on 3.6.4).
- Landing hero / FAQ cite v3.6.4. `llms.txt` states Air-Gap Map is current and Crystal Seal is 3.6.0-3.6.3.
- Added `LIVE-SITES.md` + `live-sites-registry.json`. Lockstep rejects a hardcoded Crystal Seal release title.

### Public site ops
- `SEO_BASE`, `SEO_CONTENT_ALIAS`, and `SEO_CARD_URL` must be https URLs on `ghost.jonbailey.xyz` or `ghost-continuum.pages.dev`. Userinfo, http, loopback, and leading-dash values fail closed.
- IndexNow `host` / `keyLocation` / `urlList` are built from the sanitized origin so credentials cannot leak to IndexNow or Bing.
- HEAD treats Cloudflare 403 as expected; 401, 429, 404, and 5xx fail (no false green on blocked assets).
- Both scripts read `VERSION` / `CODENAME` from `version.js`. curl passes `--` before URLs. PowerShell catch blocks are real PowerShell.
- Apex challenge fallback still verifies Pages, but prints WARN so a custom-domain interstitial is visible.
- Tweet-card CLI takes origin + version first so a dropped empty `SEO_CARD_URL` cannot HEAD the homepage. Card Content-Type falls back to the Pages alias like HTML does. PowerShell IndexNow POSTs via curl.exe.

## [3.6.4] - 2026-08-28 - Air-Gap Map

### Holographic map
- Command Nexus fabric map vendors Three.js r160 at `/vendor/three.module.js` so WebGL works with no CDN.
- Import map points at the vendor file. Canvas 2D fallback remains if WebGL is blocked.

## [3.6.3] - 2026-08-15 - Crystal Seal

### No-console Windows spawn
- Stopped using `cmd /c start` to open the hub (that still flashes). Windows now uses `explorer.exe` on the loopback URL.
- Stopped using `detached: true` for Ghost LAN. On Windows that flag allocates its own console even with `windowsHide`.
- Hub and start-stack spawn `sentinel.js` as a hidden child of the hub process (`spawnHidden`).

## [3.6.2] - 2026-08-15 - Crystal Seal

### Windows console
- Ghost LAN background start no longer calls `cmd.exe /c start /MIN`. The sentinel is spawned with `windowsHide` so a black console does not flash on every start or restart.
- Browser open helpers pass `windowsHide` as well.

## [3.6.1] - 2026-08-15 - Crystal Seal

### Evasion-class probe invert
- `analyzeRequest` now scores header-starved clients, UUID/MAC/IPv4 list carriers, VM-sandbox path recon, and `.cpl` / rundll32 / control.exe paths. High score still only switches morph to bare/stealth.
- Ghost LAN classifies `encoded-blob`, `sideload`, and `anti-emu` probes as minimal-response. Anti-emu paths also trip the default trap list.
- Threat-response tags those hits as `evasion-probe`. NL query accepts "evasion" / "packer" / "sideload".
- `npm test` now runs `packages/ghost-lan/test/ops-verify.js`.
- Threat model documents that host packer residue (stolen certs, entropy padding, ETW stub patches) stays on the host integrity plane.

### Portable Windows package
- `GhostContinuum.exe` portable zip (bundled Node + thin launcher) is the GitHub Release artifact for operators who do not want to install Node.

## [Unreleased] - Hub safe GET /api/threat/watch

### Control-plane hygiene
- `GET /api/threat/watch` is read-only. Quiet-hours morph ticks and threat notifications no longer run on GET (a foreign tab can fire a no-`Origin` GET via `<img>`, which bypasses the mutating-route CSRF lock).
- Those jobs run on a hub timer instead (`hubWatchIntervalMs`, default 15s, `0` disables). No tokens in HTML. Landing untouched.

## [Unreleased] - Hub read-path lock

### Control-plane hygiene
- Every `/api/*` method (GET included) requires the hub bearer when `hubToken` / `GC_HUB_TOKEN` is set. The local hub accepts an `Authorization` bearer or the HttpOnly `gc-hub-token` cookie.
- Extra (tunneled) hosts always require a configured token; `/api/*` returns `401` without it.
- Loopback HTML may set an HttpOnly `SameSite=Strict` cookie. The bearer is never injected into JavaScript.

## [Unreleased] - Hub Host / Origin lock

### Control-plane hygiene
- Command Nexus rejects non-loopback `Host` headers (`421`) so a DNS-rebinding tab cannot read `/api/status` or the HTML boot token.
- Mutating `/api/*` rejects a foreign `Origin` (`403`) so a random website cannot CSRF the local hub. CLI / curl (no `Origin`) still work.
- Extra tunnel hostnames are opt-in via `hubAllowedHosts` or `GC_HUB_ALLOWED_HOSTS` - hostnames only, never secrets.
- `ghost-continuum doctor` reports the lock and warns when extra hosts are declared without a hub token.

## [3.6.0] - 2026-08-14 - Crystal Seal

### Sealed forensic replay
- Incident export now hashes evidence **after** files are written (portable relative paths in `MANIFEST.json`).
- Each seal includes a standalone `replay.html` - open offline, print to PDF, step events with j/k.
- Local CLI: `ghost-continuum seal [label]` and `ghost-continuum verify [dir|.tgz]`.
- Hub returns `manifestHash` + `replayUrl`; Forensics strip offers OPEN REPLAY.
- Threat-response SEAL uses the same bundle path.

### Hub write-path hardening (first cut as v3.5.1)
- Merkle ledger tracks its entry count incrementally instead of re-reading the entire chain on every append - event persistence is O(1) per event again (was O(n)/append, O(n²) under campaign/threat bursts, stalling the hub under sustained load).
- `verifyLedger` anchors on the first entry of its verification window, so chains longer than the window (default 5000) verify correctly and terminate at the stored root instead of falsely reporting a chain break.
- Mutating `POST /api/*` routes are protected by a per-IP fixed-window rate limit (default 120/10s, `429` with `Retry-After`; tune with `writeRateLimitMax` / `writeRateLimitWindowMs`, `0` disables). A write flood can no longer monopolize the serialized persistence path; the read path stays responsive.

### Release + ops
- `.github/workflows/release.yml` auto-publishes a GitHub Release from the matching CHANGELOG section on every `vX.Y.Z` tag push.
- Portable `scripts/deploy-site.sh` (`npm run deploy:site:unix`) and `scripts/post-deploy-seo.sh` (`npm run deploy:seo:unix`) mirror the Windows-only deploy/SEO scripts so the site can be published from Linux/macOS/CI.
- Release checklist for contributors: `docs/RELEASING.md`.

### Version lockstep
- Single source of truth: `packages/core/src/version.js` (`VERSION`, `CODENAME`). Hub omega status, continuum nexus status, and CLI banners interpolate it. `ghost-continuum version` prints the same pair.
- Command Nexus PWA CSS cache-bust and service-worker shell URLs now match 3.6.0 (were still `?v=3.5.0`, so returning clients kept the old sheet).
- Landing `dataset.version`, deploy sitemap image title, and production manifest version/codename aligned to Crystal Seal.
- Command Nexus badge fallbacks, README design badge, and hub-ui meta copy use Crystal Seal (were still Crystal Membrane).
- `test/version-lockstep.js` fails the suite if live product files drift off `package.json`.

### Tests
- `test/seal-bundle.js` (hash-after-write, tamper, HTML escape, CLI verify).
- `test/hardening.js` (write-side rate limiter + ledger counter/windowed verification).
- `test/version-lockstep.js` (package version vs API, PWA, landing, deploy copy).

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [3.5.0] - 2026-08-13 - Crystal Membrane (engine)

### Command Nexus + engine
- Natural-language query now honors time windows (last hour / 24h / 7d) and AND-filters a typed IPv4.
- Extra query intents: containment, Merkle/forensics, Home Shield.
- Command palette (Ctrl/Cmd+K) for views, LIVE/DEMO, RESPOND, evolve, seal, canned queries.
- Keyboard cockpit: 1-5 switch views, / focuses query, Esc closes palette then dossier.
- Node dossier: plain-language "why it matters", focus restore on close.
- Version truth unified to 3.5.0 Crystal Membrane (hub API, CLI, PWA shell).

### Tests
- `test/nl-query.js` and `test/command-palette.js`.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [3.4.0] - 2026-08-13 - Crystal Membrane

### Public site (ghost.jonbailey.xyz)
- Grok 4.6 craft pass on Luminous Membrane: semantic tokens, fluid type roles, full motion token set, reduced-transparency path, view transitions.
- Fleet chrome: brand island + @suddenlyjon X follow pill, discreet hits.jonbailey.xyz counter, tweet card ?v=3.4.0.
- Marketing UX: one primary CTA + quiet secondary; sticky install bar and mobile dock appear after the hero and are dismissible.
- A11y: 44px targets, skip-link, designed focus, install-tab arrow keys, FAQ schema matches visible questions.
- Perf: critical Fontshare faces only, font preload, idle Twitter pixel, LCP logo preload.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [3.3.7] - 2026-08-01 - Crystal Nexus

### Command Nexus
- Tabbed cockpit: Overview · Ghost LAN · Genome · Forensics · Home Shield.
- Banner fabric map with hover-expand over the full center bento; pin with EXPAND.
- Uniform under-map deck: Protection Layers · OPS · Household Devices · Progress Hygiene (hover expands upward).
- Best Decoy Personalities in left column; Operator chip follows @suddenlyjon on X.
- Simple help glass tips (plain language) on by default; TIPS ON/OFF toggle.
- Ghost LAN native tab via hub `/api/ghost-lan` proxy (no second window required).
- Membrane 3D palette, soft dust field, morph-reactive lighting; canvas fallback retained.

### Public site
- Architecture infographic + OG share cards for Crystal Nexus v3.3.7.
- Hub preview + llms.txt / SEO suite refreshed.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.


Living Digital Immune System - polymorphic deception, holographic Command Nexus, Merkle forensics.

## [3.2.0] - 2026-08-01 - Crystal Bento

### Command Nexus (packages/hub-ui)
- **Crystal Bento** modular membrane dashboard: hero fabric map, efficacy gauges, operator sentinel, NSGA-II genome, eight sensor planes, morph modes, Ghost Intelligence, threat/ops, Forensic Time Machine, Merkle integrity strip.
- Refined Luminous Membrane tokens with legacy aliases preserved.
- Membrane micro-interactions, crystalline edge highlights, gauge breath, skeleton shimmer; full prefers-reduced-motion path.
- Version chrome, PWA shell cache, and API status codename -> 3.2.0 Crystal Bento.

### Public site + /hub/
- Static hub preview rebuilt as Crystal Bento showcase with FAQ + SoftwareApplication JSON-LD.
- Architecture infographic + OG share cards cache-bust ?v=3.2.0.
- SEO/AEO: llms.txt, sitemap, IndexNow.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [3.1.0] - 2026-08-01 - Luminous Membrane

### Public site + design system
- Full premium rebrand: Luminous Membrane / Crystal Sentinel art direction.
- Design tokens: soft teal, pearl, warm charcoal (no pure void, neon HUD, or CRT scanlines).
- Self-hosted Fontshare Clash Display + Satoshi; membrane microinteractions; WCAG-minded focus rings.
- Regenerated 1200x630 OG / share cards; architecture infographic; hub static preview.
- Docs: `docs/DESIGN-SYSTEM-LUMINOUS-MEMBRANE.md`, `docs/VISUAL-CHANGELOG-3.1-LUMINOUS-MEMBRANE.md`.

### Command Nexus
- Same visual language as the public site; scanlines retired; softer operator chrome.
- Demo / holo / operator rain palettes remapped to membrane teal system.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [3.0.0] - 2026-07-23 - OMEGA ASCENDANT

### Public site
- Complete redesign of `landing/` into an immersive single-page Command interface (deep void aesthetic, glass panels, Orbitron + IBM Plex).
- Cinematic hero with live Canvas holographic map preview and synthetic campaign loop.
- Interactive eight-plane architecture explorer (Ghost LAN through Trench Coat) with keyboard support.
- Client-side "Enter the Nexus" lifecycle demo: detect → morph → contain → seal with morph switcher and gauges.
- Home Shield spotlight, efficacy gauges (illustrative demo data), copy-to-clipboard install, first-5-minutes walkthrough, FAQ accordion.
- Modular assets: `landing/css/ascend.css`, `landing/js/*`; deploy pipeline and CSP updated for static CSS/JS.
- SEO suite refreshed for v3.0 (meta, JSON-LD, `llms.txt`, sitemap, theme-color).

### Command Nexus
- Branding and version chrome → **v3.0.0 OMEGA ASCENDANT**.
- Deeper void palette alignment; Ghost Voice speaking/listening feedback; reduced-motion freezes idle map orbit.
- PWA service worker cache list expanded; cache name bumped to v3.

### Core / packaging
- Continuum nexus status version and CLI banners aligned to 3.0.0.
- Optional Docker + docker-compose convenience packaging (engine remains zero npm deps).
- Docs: README, OMEGA-v3, DEPLOY-JONBAILEY, SECURITY supported versions.

### Philosophy (unchanged)
- Defensive-only · local-first · zero core npm dependencies · authorized networks only · MIT · no eval.

## [2.0.0] - OMEGA IMMUNE

- Holographic Command Nexus (Three.js + canvas fallback), Forensic Time Machine, Ghost Voice.
- NSGA-II multi-objective genome evolution, Chad leaderboard, predictive cones.
- SSE live fabric, demo campaign, threat RESPOND pipeline, plane toggles including Trench Coat.
- Home Shield wizard, language packs, kid mode, quiet hours, alerts, PWA foundations.
- Merkle trust fabric, STIX/TAXII 2.1.

## [1.0.x]

- Initial Living Deception Continuum: Ghost LAN, edge tripwires, genome pool, hub API/UI, sealed incidents.
