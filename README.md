# AXION — Phase 1.3 Browser Prototype

**AXION** is a lightweight, calm, desktop-oriented personal productivity companion designed around clarity and low cognitive load: **Always within reach. Never in the way.**

Phase 1.3 builds directly on the existing React + TypeScript + Vite prototype in `c:\AXION` with additive backward-compatible data protection, **Soft Cell Highlight** deadline styling, **Selected-Date drag-and-drop rescheduling**, a timed **Reflex Lab** aim-training drill, **3 original Companion character concepts × 6 expression states**, and an expanded **42-quote Daily Transmission** catalog.

> **Scope Note:** Phase 1.3 remains strictly a browser prototype. Native Windows integration (Tauri, Rust, OS autostart, system tray, and native always-on-top behavior) is intentionally excluded, and no final AXION Companion character is locked in yet pending Product Owner approval.

---

## Phase 1.3 Key Improvements

- **Data Protection & Backup (`src/utils/dataIntegrity.ts`, `src/stores/useAxionStore.ts`):** Keeps `localStorage` key `axion-phase1-2-state-v1` unchanged with a strictly additive `merge` handler so user-created events, exam schedules, tasks, deadlines, rooms, and notes are never overwritten. Adds JSON backup export and a 2-step confirmation guard on Reset demo data in Settings.
- **Calendar Soft Cell Highlight (`MonthView.tsx`, `tokens.css`):** Full-cell muted-sage highlight (`rgba(163, 177, 138, 0.12)` bg, `rgba(163, 177, 138, 0.24)` border, `rgba(163, 177, 138, 0.18)` hover) replaces dots as the primary Month View deadline indicator, driven solely by active (incomplete, non-archived, valid-date) tasks via `getActiveDeadlineTasks`.
- **Selected-Date Drag-and-Drop (`SelectedDatePanel.tsx`, `CalendarPage.tsx`):** Every Scheduled event row is draggable onto Month View dates or Week View 30-minute snapped time slots (preserving duration), including events hidden behind `+N more`. Drops always open `RescheduleConfirmDialog` with conflict detection, room editing, and Cancel/Confirm.
- **Timed Reflex Lab (`ReflexLabPage.tsx`, `src/utils/reflex.ts`):** Finite 60s (default) and 90s sessions with Ready → 3-2-1 Countdown → Active → Complete → Results flow, bounded targets, monotonic `performance.now()` reaction timing, documented accuracy formula (`hits ÷ (hits + misses)`), post-end scoring lock, persisted recent history (max 20), and optional Main Quest gating.
- **Companion Character Exploration (`src/components/companion/`):** Side-by-side preview of **AETHER** (Minimal Expressive Orb), **KINETIC** (Small Futuristic Robot), and **EIGEN** (Abstract Scientific AI Entity) across 6 expression states (`Idle`, `Curious`, `Thinking`, `Reminder`, `Happy`, `Sleeping`), with compositor-only motion, Pause/Resume control, and live `prefers-reduced-motion` support. Neutral AXION reticle stays the approved default.
- **Daily Transmission Expansion (`src/data/quotes.ts`):** Expanded to 42 verified, non-duplicate entries (7 per theme across Discipline, Courage, Love, Moving On, Ambition, and Comeback), preserving both user-provided quotes and deterministic FNV-1a daily selection.

---

## Quick Start

```bash
npm install
npm run dev
```

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm run build` | Typecheck and build the production bundle into `dist/` |
| `npm run preview` | Preview the production bundle locally |

---

## Phase 1.2 Key Improvements

### Overview (`OverviewPage.tsx`, `DailyTransmission.tsx`)
- The deterministic daily motivational quote (`DailyTransmission`) is now the primary **`<h1>` editorial headline** with attribution directly below, preserving the non-destructive **`Next`** preview and **`Today’s`** reset.
- Removed the redundant mid-page quote box and `"Quiet hours."` heading.
- Simplified **Main Quest** to title, optional notes preview, priority, optional category (`Study` / `Work`), and due date—removing focus duration / Pomodoro metadata.
- Updated hierarchy: **Today’s Schedule**, **Main Quest**, **Today’s Tasks** (primary column) paired with **Daily Progress**, **Upcoming Deadlines**, and **Upcoming Events** (future-only secondary column).

### Calendar (`CalendarPage.tsx`, `MonthView.tsx`, `WeekView.tsx`, `SelectedDatePanel.tsx`)
- **Higher-contrast deadline markers:** Enlarged `9px` semantic dots (Terracotta overdue, Amber today/`H-1`, Sage `H-2+`) with subtle ring outlines, tabular count badges for multiple deadlines, and full hover tooltips.
- **Selected-date synchronization:** Single Zustand source of truth (`selectedDate`), immediate update of Scheduled events and Deadlines on every click, automatic cursor sync, and clean stale-event clearing on month/week navigation.
- **Unified New / Edit Event dialog (`EventFormDialog.tsx`):** Single primary **`New Event`** button in the toolbar using a native accessible `<dialog>` with title, date (prefilled with selected date), start time, end time validation (`end > start`), optional room/location, and optional notes.
- **Drag-and-drop rescheduling (`RescheduleConfirmDialog.tsx`):** Drag events across dates in Month view or 30-minute snapped time slots in Week view while preserving duration. Dropping **never saves silently**—a confirmation dialog compares Original vs Proposed date/time, lets you adjust Room/Location, detects scheduling conflicts, and supports Cancel or Confirm.
- **Prominent Selected Date Panel (`SelectedDatePanel.tsx`):** Spans full workspace width below Calendar on `1080px`/`1440px` viewports and sits in a generous `~673px` side column at `1920px`. Larger typography gives long exam names (e.g., `UAS Bayesian Data Analysis — Statistical Modeling Final`) clean reading room. **Upcoming Events** starts **collapsed by default**.

### AXION Desktop Widget Simulation (`AxionWidget.tsx`)
- Neutral AXION reticle identity (pet character design deferred).
- **Simulated startup:** Always opens **Compact** (`280px × ~168px`) in the upper-right viewport area; `widgetExpanded` is intentionally not persisted so fresh loads start compact.
- **Compact state:** AXION identity, semantic status dot, next deadline with due date & countdown pill, today's progress bar, and quick Calendar/Expand/Hide actions.
- **Expanded state (`356px` wide, `≤452px` tall):** Today's date, mute/unmute chime, reset position, daily progress, up to 4 today's tasks with working checkboxes, next deadline & upcoming event links, and Open Calendar / Open Dashboard actions.
- **Interactions & Reminder integration:** Pointer dragging on top bar only (controls never trigger drag), viewport clamping, double-click snap-back, persisted visibility/position, and non-duplicating reminder integration (`H-2`, `H-1`, deadline-day, single chime per reminder ID, fallback bottom-right toast only when widget is hidden).

---

## Validation Screenshots (`1440 × 900`)

Saved in `docs/screenshots/`:

1. `01-overview.png` — Refined Overview with quote headline & simplified Main Quest
2. `02-calendar-deadlines.png` — Calendar Month view with larger semantic deadline markers & counts
3. `03-calendar-selected-date.png` — Expanded Selected Date panel with clear typography & collapsed Upcoming Events
4. `04-calendar-new-event.png` — Unified New Event dialog with end-time validation
5. `05-calendar-reschedule-confirm.png` — Drag-and-drop rescheduling confirmation with conflict alert & room edit
6. `06-widget-compact.png` — Compact AXION Desktop Widget
7. `07-widget-expanded.png` — Expanded AXION Desktop Widget
8. `08-widget-reminder.png` — Compact Widget integrated reminder state
