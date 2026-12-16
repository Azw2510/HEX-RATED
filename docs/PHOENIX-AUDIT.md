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

## 2026-12-15 divergence checkpoint
GitHub compare main...branch, ahead/behind:
- atlas-landing: 0: 3
- homepage-snowfall: 0: 15
- interface-refresh: 0: 11
- menu-and-hydra-roadmap: 0: 5
- playoff-start-sit: 0: 52
- rating-integrity-diagnostics: 0: 25
- season-boom-bust-totals: 0: 27
- season-stat-accuracy: 0: 1
- season-stats-colors: 0: 9
- smart-search-performance: 0: 43
- start-sit-first: 0: 7
- talent-engine: 0: 48
- track-site-source: 0: 69
- v4-1-fantasy-search: 0: 65
- v4-2-1-durability: 0: 56
- v4-2-hex-foundation: 0: 61
- v4-5-accuracy-charts: 0: 35
- v5-scoring-foundation: 16: 21
- v5-unified-engine: 1: 16
- project-phoenix: 1: 0
17 historical branches have no unique commits; retain history. v5-unified-engine has unique site/index.html changes, review pending. v5-scoring-foundation has eight changed paths; reviewed seven non-engine files. Evidence: https://github.com/Azw2510/HEX-RATED/compare/main...v5-scoring-foundation
Keep concepts: SQLite player/season/week primary key, SHA256 source manifest, integrity gate and atomic rename; chronological prediction ledger and no monetization before 2029. Rebuild scripts/audit_nfl.py (19cfb4fff0be9980f1f0e3490cdd792e090dd241): name matching for benchmarks, single source. Rebuild scripts/build_career_db.py (c981933d4cb096958ce7823d384e29c41f560e92): hardcoded week 1–18, excludes playoffs, requires all seasons since 1999, no retries or freshness timestamps. Neither independently verifies stats. Rebuild three v5 workflows: hardcoded 2026, branch triggers, artifact-only output, no autonomous schedule; preserve read-only validation permissions. Rebuild tests/v5-foundation.test.cjs: preserve duplicate rejection, scoring order and durability uncertainty cases; legacy function extraction is not end-to-end testing. Preserve docs/ROADMAP-2029.md product principles.
New requirements: individual kickoff locks, stop weather polling at kickoff, pregame roof/weather, permitted insider feeds with reported versus confirmed status, X Spotlight deferred. Preserve prediction snapshots.
Stage 1 remains open: divergent engine/UI review, archive/image review, licensing, workflow logs and live verification. Documentation checkpoint only; no runtime tests or production changes.

## 2026-12-16 divergent implementation and durability review
Reviewed engine.js at v5-scoring-foundation (blob f0cc0a93a533fa928daad1a818eef58aa8d89515) and site/index.html at v5-unified-engine (blob 6c00f913b50260d94ae20d169830774570ebabc8), against main engine blob d3a802f877528ce345b26cf487c139f9fbfa8d16 and UI blob f2401468a55c483a31bba434a212af2b786f7837.
- Rebuild ranked search (unified UI lines 169–170; main UI 502–503): preserve exact/prefix relevance, fantasy eligibility and production tie-break; do not hide players solely because weekly evidence is missing.
- Rebuild snapshot reader (unified UI 154; main UI 457): current nonempty-array checks do not establish freshness or statistical validity. Preserve central publishing concept, add versioned schema and source provenance.
- Rebuild weekly model (foundation engine 87, 96–97): regular-season-only schedule and reweighted missing axes; require actual kickoff timestamps and explicit missing-data status. Preserve separate weekly radar and tie handling (unified UI 145–150, 211–213).
- Rebuild career archive (foundation engine 213–217): browser IndexedDB, regular season only, week ceiling 18; centralize durable history and include postseason separately.
- Rebuild durability (main engine 162–164): prior seasons weighted by 0.65^age; grade = 99*(weighted available+4)/(weighted known+5), minimum four known games; unknown games reduce confidence but do not directly prevent grade publication. Example synthetic four known available games yields 88/99 regardless of unknown history. Require independently supported eligibility denominator, separate injury absences from other absences and disclose coverage. CMC screenshot is a regression candidate, not proof of exact underlying grade. No arbitrary player-specific adjustment.
- Main UI and engine differ; main UI uses publishedWeekly while engine retains browser fetch and legacy paths. Cut duplicate implementation only in stage 3; preserve four-player comparison, roster view, radar, stats and branding. Replace Talent with Scoring consistently and test full player names on narrow screens.
Audit remains open: archive/image inspection, source rights, workflow logs and live independent verification. No runtime code changed or tested. Synthetic arithmetic check only. Production untouched.

## 2026-12-16 operational audit
Production run 49248077018, build job 151510943667 (Dec 14): https://github.com/Azw2510/HEX-RATED/actions/runs/49248077018/job/151510943667 . Ten PASS lines from node test.mjs; build wrote 2,309,934-byte snapshot; deploy job 151511157344 succeeded. Historical production tests only. Diagnostics show blank source IDs for Achane, Dart, Pacheco and Pittman with name candidates; Conner had no matched season record. Require explicit crosswalk and quarantine unresolved joins. Game counts not independently verified.
Upstream documentation checked Dec 16: https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html and https://opensourcefootball.com/posts/2026-12-11-nflverse-news/ . Actual workflow schedule at https://status.nflverse.com/; player/team stats follow game-window releases, injuries/rosters daily, schedule changes every few minutes on game days; recheck Wednesday night/Thursday for corrections. Separate poll time, upstream modification and data cutoff; conditional requests; unchanged data is not fresh data. License overview https://github.com/nflverse states most release data CC-BY 4.0, FTN CC-BY-SA 4.0, exceptions per release. Require dataset attribution/license manifest; exclude FTN pending share-alike review. Sleeper terms, individual dataset exceptions, archive/image review and independent live verification still open. No new runtime tests or production changes.

## 2026-12-16 archive and source permissions checkpoint
ZIP blob f0cd754c46ee68fbc766049b60ea71d40cc33861: parsed central directory, six entries (uncompressed bytes / CRC32): build.mjs 2309 / 8c2ee65e; README.md 3069 / 1788af84; test.mjs 1477 / a1598c88; engine.js 54628 / 387e2f8c; site/index.html 63248 / 7e4c4f04; .github/workflows/publish.yml 811 / ca72a912. Five sizes differ from baseline; archive is historical, not a byte-identical backup. Cut only after unique content review; preserve history. Atlas asset blob ec3769353318b6cc630d2a5d1980f55e685f2d6c: 206684 bytes, RIFF/WEBP/VP8 signature confirmed; visual and rights review pending.
Sleeper official docs https://docs.sleeper.com/ checked Dec 16: free read-only noncommercial use; commercial licensing requires separate agreement. Full player directory at most daily; cache centrally. General ceiling 1000 requests/minute; use substantially lower limits. Do not rely on undocumented stats/projection endpoints. Commercial release must disable Sleeper-dependent ingestion/publication unless rights established. No paid services authorized. Public availability alone does not establish automated reuse rights.
Checks: six ZIP directory entries and WebP signature confirmed; no runtime replacement tests. Stage 1 remains open: archive unique content, image rights/visual review, dataset-specific rights and independent stats verification. Main unchanged at c18e6164fb2c17098513641a00aa597c8602f87f; Phoenix four commits ahead before this checkpoint.
