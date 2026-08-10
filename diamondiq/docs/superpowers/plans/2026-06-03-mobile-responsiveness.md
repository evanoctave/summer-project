# Mobile Responsiveness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Basevolytics look correct and usable on a 375px (iPhone) viewport — bottom tab bar for nav, fixed Teams grid, fixed Leaders tab/pill row.

**Architecture:** New `BottomNav` component handles mobile navigation as a fixed bottom bar. `Layout` renders it and adds bottom padding so content clears the bar. Two page-level Tailwind class fixes handle the data-dense grid and tab layouts.

**Tech Stack:** React/Vite/TypeScript/Tailwind, lucide-react (already installed), react-router-dom (already installed)

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `apps/web/src/components/BottomNav.tsx` | **Create** | Fixed mobile nav bar with 4 tabs |
| `apps/web/src/components/Layout.tsx` | **Modify** | Render BottomNav + add bottom padding |
| `apps/web/src/pages/TeamsPage.tsx` | **Modify** | Fix 5-column grid to 3-column on mobile |
| `apps/web/src/pages/LeadersPage.tsx` | **Modify** | Stack tabs and pills vertically on mobile |

---

## Task 1: Create BottomNav component

**What this does:** Builds the fixed bottom navigation bar. It only shows on mobile (`block sm:hidden`). Four tabs link to the main routes. The active tab highlights in accent green using `useLocation()` to detect the current path.

**Files:**
- Create: `apps/web/src/components/BottomNav.tsx`

- [ ] **Step 1: Create the component file**

Create `apps/web/src/components/BottomNav.tsx` and paste this exactly:

```tsx
import { Link, useLocation } from 'react-router-dom'
import { Search, BarChart2, Shield, Star } from 'lucide-react'

const TABS = [
  { label: 'Home',      icon: Search,   path: '/' },
  { label: 'Leaders',   icon: BarChart2, path: '/leaders' },
  { label: 'Teams',     icon: Shield,   path: '/teams' },
  { label: 'Watchlist', icon: Star,     path: '/watchlist' },
]

export default function BottomNav() {
  const { pathname } = useLocation()

  function isActive(path: string) {
    if (path === '/') return pathname === '/'
    return pathname.startsWith(path)
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 block sm:hidden bg-canvas border-t border-border h-14">
      <div className="flex items-stretch h-full">
        {TABS.map(({ label, icon: Icon, path }) => (
          <Link
            key={path}
            to={path}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
              isActive(path) ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            <Icon size={20} strokeWidth={isActive(path) ? 2.25 : 1.75} />
            <span className="text-2xs font-semibold">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
```

**Why each part works:**
- `block sm:hidden` — visible on mobile, gone on tablet/desktop
- `fixed bottom-0 left-0 right-0 z-50` — always pinned to the bottom of the viewport, above all other content
- `isActive('/')` checks exact match for home so that `/leaders` doesn't also highlight Home
- `isActive(path)` uses `startsWith` so `/teams/147` correctly highlights the Teams tab
- `strokeWidth` gets slightly bolder on the active tab for extra emphasis

- [ ] **Step 2: Check the browser**

Make sure `npm run dev` is running. Shrink your browser window to 375px wide (or open DevTools → Toggle device toolbar → iPhone 14). You should see a white bar at the bottom with four tabs. Tapping each one should navigate and highlight in green.

---

## Task 2: Wire BottomNav into Layout

**What this does:** `Layout` is the shell that wraps every page. We add two things: render `<BottomNav />` so it appears on every page, and add `pb-14 sm:pb-0` to the wrapper div so page content isn't hidden behind the bar on mobile.

**Files:**
- Modify: `apps/web/src/components/Layout.tsx`

- [ ] **Step 1: Replace the entire Layout file**

Open `apps/web/src/components/Layout.tsx`. Select all and replace with:

```tsx
import { ReactNode } from 'react'
import BottomNav from './BottomNav'

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink font-sans pb-14 sm:pb-0">
      {children}
      <BottomNav />
    </div>
  )
}
```

**Why `pb-14 sm:pb-0`:** The bottom nav is `h-14` (56px tall). Without padding, the last bit of page content sits behind it on mobile. `pb-14` adds 56px of space at the bottom on mobile only. `sm:pb-0` removes it on desktop where there's no nav bar.

- [ ] **Step 2: Verify in browser**

At 375px: scroll to the bottom of any page. The footer or last content element should sit above the nav bar, not behind it. On desktop (wider than 640px), the nav bar should disappear entirely and the bottom padding should be gone.

- [ ] **Step 3: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/components/BottomNav.tsx diamondiq/apps/web/src/components/Layout.tsx
git commit -m "feat: add mobile bottom nav bar and Layout bottom padding"
```

---

## Task 3: Fix TeamsPage grid

**What this does:** The team grid uses `grid-cols-5` which means 5 equal columns at every screen size. At 375px, each column is about 63px — the team name text overflows and logos look cramped. We change it to 3 columns on mobile.

**Files:**
- Modify: `apps/web/src/pages/TeamsPage.tsx`

- [ ] **Step 1: Find and update the grid class**

Open `apps/web/src/pages/TeamsPage.tsx`. Find this line (around line 100):

```tsx
<div className="grid grid-cols-5 gap-3">
```

Change it to:

```tsx
<div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
```

That's the only change in this file.

**Why 3 columns:** Each division has exactly 5 teams. At 375px, 3 columns gives each card ~115px — enough for a logo, short team name, and W-L. The second row has 2 cards (centered by the grid). On desktop, all 5 stay in one row as before.

- [ ] **Step 2: Check the browser**

At 375px, open `/teams`. Each division should show 3 team cards in the first row and 2 in the second. Team names should be readable. On desktop, all 5 still appear in one row.

- [ ] **Step 3: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/pages/TeamsPage.tsx
git commit -m "style: fix TeamsPage team grid to 3 columns on mobile"
```

---

## Task 4: Fix LeadersPage tab/pill layout

**What this does:** The Hitting/Pitching tabs and the stat pills (AVG, HR, RBI, OPS) currently sit in a single `flex justify-between` row. At 375px, these two groups together need ~370px — almost the full viewport. On mobile we stack them: tabs on top (with the dividing line below), pills on the row beneath.

**Files:**
- Modify: `apps/web/src/pages/LeadersPage.tsx`

- [ ] **Step 1: Find the tab/pill container**

Open `apps/web/src/pages/LeadersPage.tsx`. Find this block (around line 76):

```tsx
        {/* Tabs + stat pills */}
        <div className="flex items-end justify-between border-b border-border mb-4">
          <div className="flex">
            {(['hitting', 'pitching'] as StatGroup[]).map((g) => (
              <button key={g} onClick={() => handleGroupChange(g)} className={tabClass(g)}>
                {g}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pb-3">
            {statOptions.map((s) => (
              <button key={s.value} onClick={() => setStat(s.value)} className={pillClass(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
```

- [ ] **Step 2: Replace that block**

Replace the entire block above with:

```tsx
        {/* Tabs + stat pills */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between border-b border-border mb-4">
          <div className="flex">
            {(['hitting', 'pitching'] as StatGroup[]).map((g) => (
              <button key={g} onClick={() => handleGroupChange(g)} className={tabClass(g)}>
                {g}
              </button>
            ))}
          </div>
          <div className="flex gap-2 py-3 flex-wrap">
            {statOptions.map((s) => (
              <button key={s.value} onClick={() => setStat(s.value)} className={pillClass(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
```

**What changed and why:**
- Outer div: added `flex-col sm:flex-row sm:items-end sm:justify-between` — on mobile it stacks vertically, on desktop it's the same side-by-side layout as before
- Pills div: `pb-3` → `py-3` (adds top padding too since it's now below the tabs) and added `flex-wrap` so if there are ever more pills they wrap instead of overflow

- [ ] **Step 3: Check the browser**

At 375px, open `/leaders`. You should see:
- "Hitting" and "Pitching" tabs on their own row with the green underline
- AVG / HR / RBI / OPS pills on the row below
- The dividing line (border-b) runs under both rows

On desktop (wider than 640px): tabs and pills are back side-by-side on one row.

- [ ] **Step 4: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/pages/LeadersPage.tsx
git commit -m "style: stack Leaders tabs and pills vertically on mobile"
```

---

## Done

All four changes complete. Final check — resize to 375px and walk through:

1. **All pages** — bottom nav bar visible, 4 tabs, correct active highlight
2. **`/teams`** — 3-column team grid, names readable
3. **`/leaders`** — tabs and pills stacked, no overflow
4. **Resize to desktop** — nav bar gone, Teams back to 5 columns, Leaders tabs/pills side-by-side

Run full test suite to confirm nothing broke:
```bash
cd "/Users/evanoctave/summer project/diamondiq/apps/api" && npm test
```
