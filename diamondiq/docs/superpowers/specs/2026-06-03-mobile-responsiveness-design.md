# Mobile Responsiveness Design Spec

**Date:** 2026-06-03
**Day:** 7

---

## Goal

Basevolytics looks correct and usable on a 375px (iPhone) viewport. No content overflows, navigation is reachable, and data-dense pages reflow gracefully.

---

## Problems Being Solved

| Page / Component | Issue at 375px |
|-----------------|---------------|
| All pages | Nav links (Leaders, Teams, Watchlist), season selector, and search button are all `hidden sm:*` — no mobile navigation at all |
| TeamsPage | `grid-cols-5` hardcoded — 5 team cards at 375px ≈ 63px each, visually crushed |
| LeadersPage | Tabs + stat pills in a single `justify-between` row — ~370px of content at 375px viewport, overflows or wraps badly |

**Already OK (no changes needed):**
- Hero / HomePage — `grid-cols-1 lg:grid-cols-2`, stacks correctly
- GameLogTable — has `overflow-x-auto`
- WatchlistPage — `grid-cols-1 sm:grid-cols-2`
- PlayerPage stat cards — `grid-cols-2 sm:grid-cols-4 lg:grid-cols-8`
- ComparePage — stub only

---

## Solution

### 1. Bottom Tab Bar (new component)

A fixed bottom navigation bar visible only on mobile. Replaces the hidden desktop nav links.

- Component: `apps/web/src/components/BottomNav.tsx`
- Visibility: `block sm:hidden` — only shows on mobile
- Position: `fixed bottom-0 left-0 right-0 z-50`
- Height: `h-14`
- Style: `bg-canvas border-t border-border`
- 4 tabs: **Home** (Search icon), **Leaders** (BarChart2), **Teams** (Shield), **Watchlist** (Star)
- Active tab: `text-accent`, inactive: `text-ink-muted`
- Uses `useLocation()` from react-router-dom to detect active tab
- Each tab is a `<Link>` for navigation

### 2. Layout bottom padding

`Layout.tsx` renders `<BottomNav />` and adds `pb-14 sm:pb-0` to the wrapper so page content isn't hidden under the tab bar on mobile.

### 3. TeamsPage grid fix

`grid-cols-5` → `grid-cols-3 sm:grid-cols-5`

A division has exactly 5 teams. On mobile: 3 teams in the first row, 2 in the second. On desktop: all 5 in one row (unchanged).

### 4. LeadersPage tab/pill stacking

Current: tabs and pills in a single `flex justify-between` row.
Fix: outer container becomes `flex-col sm:flex-row`. On mobile, tabs appear on their own row (with the bottom border), pills wrap below. On desktop, layout is unchanged.

---

## Non-Changes

- **Header** — nav stays `hidden sm:flex`. BottomNav covers mobile navigation. No hamburger menu needed.
- **Season selector** — stays `hidden sm:block`. Default 2026 season is acceptable on mobile. Adding it to mobile is out of scope.
- **Header search button** — stays `hidden sm:inline-flex`. HomePage hero search bar is the primary search entry point.
