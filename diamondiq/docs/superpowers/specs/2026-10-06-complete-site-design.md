# Complete Site: Motion, Hot/Cold v2, Baseball-Reference depth

Date: 2026-10-06
Status: approved (autonomous session; decisions recorded here)

## Goal

Take Basevolytics from "works" to "finished": a coherent motion system, a
real Hot/Cold score with a visible breakdown, and enough data depth that a
Baseball-Reference user doesn't feel short-changed, without losing the
clean, team-identity design the app already has.

## Scope

### 1. Fix what's broken
- `@keyframes rise` animates `translateX(85%) → translateY(15%)`; with
  `fill-mode: both` every `.animate-rise` element is left permanently offset
  15% down. Replace with a true rise (translateY 14px → 0, opacity 0 → 1).
- Route changes keep the previous scroll position; add scroll-to-top.
- `SchedulePage` imports `useNavigate` and never uses it.
- No 404 route, no error boundary, no per-page document title.
- `types.ts` carries a joke interface (`EvanBarreau`); leave it, it's harmless.

### 2. Motion system
One vocabulary, defined in `index.css` and a small `lib/motion.ts`:
- `rise` (enter from below), `fade`, `scale-in` (pop for badges/rings),
  `shimmer` (skeleton), `slide-indicator` (tab underline), `draw` (SVG stroke).
- `useReveal()` hook: IntersectionObserver that adds `.is-visible` once; used
  for below-the-fold sections so long pages animate as you scroll.
- `Stagger` wrapper: sets `--i` on children so lists/tables cascade with
  `animation-delay: calc(var(--i) * 40ms)`.
- Page transition: `PageTransition` wrapper keyed on pathname (fade+rise on
  enter, 180 ms). No exit animations (keeps routing simple).
- Micro-interactions: card hover lift, button press scale, nav underline slide,
  star "pop" when toggling watchlist, score ring draw + count-up, bar fills
  for score components, table rows cascade in, chart series draw.
- Everything respects `prefers-reduced-motion` (existing global rule stays).
- No new animation library. CSS + rAF only.

### 3. Hot/Cold score v2
Replace step thresholds with a continuous, component-based score in
`utils/hotColdScore.ts`:

- Each component maps a recent-sample metric to a contribution in
  [-max, +max] via a linear ramp between a "cold" and "hot" anchor
  (league-average sits at 0). Contributions sum onto a base of 50, clamp 0–100.
- Hitters (last N games): OPS (±20), AVG (±10), HR per 15 games (±10),
  RBI per 15 games (±8), K% (±8, lower is better), BB% (±6).
- Pitchers: ERA (±20, lower better), WHIP (±12), K/9 (±10), BB/9 (±8),
  IP per outing (±6).
- Anchors live in `utils/leagueBaseline.ts` with 2026 league averages
  (AVG .244, OPS .719, ERA 4.17, WHIP 1.30, K% 22.5, BB% 8.5).
- Output adds `components: ScoreComponent[]` (`key,label,value,display,
  contribution,max,direction`), `trend: { last5, last10, last15 }` (scores
  over shorter windows, so the panel can say "heating up / cooling off"),
  and `seasonDelta` (recent OPS or ERA minus season OPS or ERA).
- Status bands unchanged: Hot ≥ 80, Warm ≥ 60, Neutral ≥ 40, Cold ≥ 20.
- Tests: update `hotColdScore.test.ts` for the new API, add component and
  trend tests.
- UI: `HotColdPanel` shows the breakdown as animated bars, a trend chip
  (▲ heating up / ▼ cooling off / → steady), and the season delta.
- New endpoint `GET /api/trending` returns the 12 hottest and 6 coldest
  players among current OPS/ERA qualifiers (top 40 each), cached 10 min.
  Home page shows it as a "Hot right now" strip.

### 4. Baseball-Reference depth
API additions (all MLB Stats API, cached):
- `GET /api/players/:id/career?group=` → `seasons[]` (year, team abbr, age,
  full stat line) + `totals`. From `yearByYear` + `career`.
- `GET /api/players/:id/splits?season=&group=` → home/away, vs LHP/RHP,
  by month. From `statSplits` (sitCodes h,a,vl,vr) + `byMonth`.
- `/stats` hitting line expands: PA, R, 2B, 3B, TB, HBP, SF, SB, CS, GIDP,
  BABIP, IBB. Pitching expands: G, GS, CG, SHO, SV, HLD, H, R, ER, HR,
  HBP, BF, K/9, BB/9, HR/9, K/BB, BABIP-ish (opp AVG), W%.
- `/gamelogs` hitting adds 2B, 3B, SB, PA; pitching adds decision (W/L/S/H
  from `isWin` + saves/holds) and pitches. `limit` max raised to 200 so the
  page can show the whole season.
- `/leaders`: hitting adds H, R, 2B, 3B, SB, BB, OBP, SLG, TB; pitching adds
  W, SV (All pool), IP, K/9, BB/9, K/BB, W%, CG, SHO. `limit` param (20/50).
- `/standings`: add GB, WC GB, streak, last 10, home/away, run diff, RS/RA,
  clinch indicator.
- `/schedule`: move off SportsBlaze to MLB `/schedule` (reliable, has scores
  and status). Supports `teamId` + `season`; `gameType=R` default.
  `GET /api/schedule/scoreboard?date=` → every game that day with status,
  linescore runs/hits/errors, inning, probable pitchers, W/L pitchers.
- `/teams/:id/roster` hydrates season stats so the roster can show a key
  line (AVG/HR/OPS or ERA/IP/K) per player.
- `GET /api/teams/:id/stats?season=` → team hitting + pitching season line.

UI:
- Player page gets tabs: Overview (current), Career (year-by-year table with
  totals), Splits (three small tables), Game Log (full season, sticky header,
  more columns). Tab switch is animated.
- Leaders: stat selector grouped, top 20/50 toggle, rank-1 highlighted,
  value bars behind numbers.
- Standings: full table per division (W, L, PCT, GB, L10, STRK, HOME, AWAY,
  RS, RA, DIFF) with the logo grid kept above as the picker.
- Team page: identity banner with record + team line, tabs Roster | Schedule
  | Team Stats.
- Home: hero + Today scoreboard (auto-refresh 60 s while any game is live) +
  Hot right now + feature strip.
- Watchlist: cards fetch live form score and show the ring.
- 404 page, ErrorBoundary, document titles.

### Non-goals
- OPS+, ERA+, WAR: not in the MLB Stats API. Skip rather than fake.
- Auth / cross-device watchlist.
- Dark mode.

## Architecture notes
- Backend keeps the pattern: route → service → `fetchFromMlb` (cached).
  New services: `scheduleService.ts`, `teamService.ts`, `trendingService.ts`.
  Cache gains an optional TTL per key.
- Frontend: `lib/motion.ts` (hooks), `components/motion/` (PageTransition,
  Reveal, Stagger). Pages stay thin; new data views are components.
- Season handling: the Header's season select drives everything; trending and
  scoreboard use the live date.
