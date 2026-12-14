# Project Phoenix — audit checkpoint 2026-12-14

Baseline: c18e6164fb2c17098513641a00aa597c8602f87f (main). Branch project-phoenix created from this exact SHA. No production changes authorized at this checkpoint.

## Complete baseline tree inventory (recursive Git tree, not truncated)
| Path | Bytes | Disposition |
|---|---:|---|
| .github/workflows/publish.yml | 811 | Rebuild; six-hour cron, Node 22, tests then build then Pages deployment |
| .github/workflows/publish.yml. | 811 | Cut in stage 3; identical blob to publish.yml |
| HEX-RATED-central-publishing.zip | 43957 | Cut in stage 3 after archive inspection; contents not inspected |
| README.md | 2243 | Rebuild documentation |
| build.mjs | 5303 | Rebuild; retain centralized snapshot contract concept |
| engine.js | 82272 | Rebuild; full source review pending |
| site/index.html | 90669 | Rebuild; preserve visual and functional requirements; full review pending |
| site/assets/atlas.webp | 206684 | Keep candidate; visual and rights review pending |
| test.mjs | 8276 | Rebuild tests; preserve behavioral coverage |

No package manifest, lockfile or tracked data snapshot in baseline tree. Runtime dependencies include Node 22, native fs/vm/fetch, GitHub Actions checkout/setup-node/configure-pages/upload-pages-artifact/deploy-pages. Build fetches Sleeper state and directory, nflverse weekly player/team stats, games, three years of rosters/injuries, combine and player IDs. No independent reconciliation in build. Required fetch has timeout but no retry/backoff. Coverage gate requires exactly 272 schedule rows and at least 100 history and aggregate rows; risks rejecting early season or changed schedule shapes. Snapshot writes use temporary file then rename; failed build prevents deploy. No explicit historical snapshot archive or discrepancy quarantine in build. README is stale regarding Talent; tests explicitly prevent Talent overwriting Scoring. Tests use synthetic fixtures and browser script syntax, not actual browser/mobile execution.

## Branch inventory
Paginated branch search returned 20 names and then an empty terminal page:
atlas-landing, homepage-snowfall, interface-refresh, main, menu-and-hydra-roadmap, playoff-start-sit, rating-integrity-diagnostics, season-boom-bust-totals, season-stat-accuracy, season-stats-colors, smart-search-performance, start-sit-first, talent-engine, track-site-source, v4-1-fantasy-search, v4-2-1-durability, v4-2-hex-foundation, v4-5-accuracy-charts, v5-scoring-foundation, v5-unified-engine.
Branch content/divergence audit still pending.

## Operational evidence
Five most recent returned workflow runs completed successfully: 49248077018, 49195740100, 49153823420, 49117267814, 49086555653. This does not establish statistical correctness. Open issue search returned zero. Workflow collection endpoint rejected; individual tracked workflow read succeeded.

## Missing / required for replacement
Schedule-aware polling with source-specific freshness; configurable scoring; independent reconciliation; stable IDs; six 1–99 axes including Scoring and weighted OVR; separate weekly/season outputs; confidence and as-of snapshots; quarantine and last-known-good; mobile regression and independent Watchtower gate. No release until these are verified. No paid services.

## Progress
Stage 1 partial: tree, branch names, README, build, tests and workflow inspected. Remaining: full engine/UI, archive/assets, branch diffs, actual workflow logs, data licensing and live statistical verification. Stage 2–4 not started. No runtime tests executed at this checkpoint. Do not treat this document as audit completion.
