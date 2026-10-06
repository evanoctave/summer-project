# Plan: Complete Site (motion, Hot/Cold v2, data depth)

Spec: `docs/superpowers/specs/2026-10-06-complete-site-design.md`
Branch: `complete-site`

Each task ends with: `npm test` (api) green, `tsc --noEmit` clean in both
workspaces, and a commit.

## Backend

1. **Cache TTL + baseline** — `cacheService.setCached(key, data, ttl?)`;
   add `utils/leagueBaseline.ts`.
2. **Hot/Cold v2** — rewrite `utils/hotColdScore.ts` (component ramps,
   `scoreHitter/scorePitcher` return `{score, components}`), update
   `analysisService` to produce `components`, `trend`, `seasonDelta`;
   update `types/analysis.ts`; rewrite tests.
3. **Expanded stat lines** — `types/player.ts` + `playerService` normalizers
   gain the extra B-Ref fields; game logs gain extra columns and decision;
   `limit` max 200.
4. **Career + splits** — `playerService.getPlayerCareer`, `getPlayerSplits`;
   routes `/career`, `/splits`.
5. **Leaders** — extend `STAT_MAP`, `limit` param, All pool for saves/holds.
6. **Standings** — extend `normalizeStandings` + test.
7. **Schedule → MLB API** — `services/scheduleService.ts`; routes
   `/api/schedule?teamId=&season=` and `/api/schedule/scoreboard?date=`;
   delete SportsBlaze client + type.
8. **Teams** — roster with hydrated key stats; `/api/teams/:id/stats`.
9. **Trending** — `services/trendingService.ts`, `/api/trending`.

## Frontend

10. **Motion foundation** — fix `rise`; add keyframes; `lib/motion.ts`
    (`useReveal`, `useCountUp`, `prefersReducedMotion`); components
    `motion/PageTransition`, `motion/Reveal`, `motion/Stagger`;
    `ScrollToTop`; `ErrorBoundary`; `NotFoundPage`; `useDocumentTitle`.
11. **Types + api client** — mirror new response shapes; new fetchers.
12. **Hot/Cold panel v2** — breakdown bars, trend chip, season delta.
13. **Player page tabs** — Overview / Career / Splits / Game Log; new
    components `CareerTable`, `SplitsPanel`, expanded `GameLogTable`,
    expanded `StatStrip` rows.
14. **Leaders page** — grouped stat picker, 20/50 toggle, value bars.
15. **Standings page** — division tables + logo picker.
16. **Team page** — banner with record, tabs Roster / Schedule / Team Stats.
17. **Home page** — scoreboard, trending strip, polished hero.
18. **Watchlist** — live form rings.
19. **Header/nav polish** — sliding active indicator, mobile nav includes
    Schedule.

## Verification
20. Build both workspaces; run the dev servers; curl every endpoint; open
    every route in a headless browser and check console for errors.
21. Update README (features, endpoints, screenshots placeholder).
