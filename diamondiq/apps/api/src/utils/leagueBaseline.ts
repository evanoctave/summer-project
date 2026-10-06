/**
 * League-average anchors for the Hot/Cold score.
 *
 * Measured from the 30 club season lines on 2026-10-06
 * (`/api/v1/teams/stats?season=2026&group=hitting|pitching&stats=season`).
 * A league-average sample scores exactly 50; each component ramps linearly
 * from its `cold` anchor (full penalty) through the average (0) to its `hot`
 * anchor (full bonus).
 */
export const LEAGUE_2026 = {
  hitting: {
    avg: 0.244,
    ops: 0.719,
    kPct: 0.225,
    bbPct: 0.085,
    /** Home runs per 15 games for a regular — about 0.15 per game. */
    hrPer15: 2.25,
    rbiPer15: 7.5,
  },
  pitching: {
    era: 4.17,
    whip: 1.30,
    kPer9: 8.5,
    bbPer9: 3.2,
    /** Innings per start for a starter. */
    ipPerStart: 5.3,
    /** Share of relief outings with zero earned runs. */
    cleanOutingRate: 0.72,
  },
} as const;
