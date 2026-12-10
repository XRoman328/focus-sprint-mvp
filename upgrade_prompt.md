Upgrade the existing Pomodoro & Focus Task Sprint web app in `frontend/` (Next.js App Router, TypeScript, Tailwind CSS) from a basic MVP into a flagship, 10/10 dark-aesthetic, depth-rich 3D-styled pro workspace while keeping the codebase clean, modular, and strictly scoped.

## First Step: Inspect & Preserve
- Inspect the existing `frontend/` files before making edits so nothing useful breaks and existing `@dnd-kit` / `lucide-react` / Vitest / Playwright setup is reused cleanly.
- Keep state in React memory (`useState` / `useReducer`) with no backend or database required; initialize with rich, realistic focus sprint dummy data.

## Visual Direction: 10/10 Dark Aesthetic + Subtle 3D Depth
- **Flagship Dark Mode (Default):** Rich deep charcoal/obsidian canvas (`#07080C`) with subtle atmospheric radial ambient lighting (`Indigo #6366F1`, `Violet #8B5CF6`, `Cyan #06B6D4` soft low-opacity glows) and crisp `1px` borders (`rgba(255,255,255,0.08)`).
- **Subtle 3D Craft:**
  - Add smooth pointer-reactive or hover 3D tilt/elevation (`transform-style: preserve-3d`, `perspective`, subtle lift `translateY` + dynamic border highlight) on task cards without making text blurry or hard to read.
  - When a task card's timer is actively running, give that card a subtle glowing focus ring/aura and `Emerald #10B981` / `Cyan #06B6D4` live pulse indicator.
  - Dragged cards should lift cleanly with elevated shadow and slight tilt.
- **Light Mode Support:** Keep a clean, high-contrast Light Mode toggle in the top header so both themes work seamlessly.
- **Typography:** Use `Inter` or `Geist` with crisp hierarchy and `tabular-nums` on all countdown timers, pomodoro counters, and column metrics.

## Upgraded Pro & Interesting Features
1. **Top Command / Focus Status Bar:**
   - Shows app title, active running timer banner (which task is currently running, live countdown, and quick `Pause` / `+1 Pomodoro` action), completed pomodoros count across the session, `Add Task` primary button, and Day/Night theme toggle.
2. **Three Columns (`Queued`, `Active Sprint`, `Completed`):**
   - Inline column title renaming on click.
   - Column header shows item count and total target/completed focus blocks.
   - Smooth drag-and-drop reordering within a column and moving across columns via `@dnd-kit`.
3. **Rich Yet Clean Task Cards:**
   - Title, concise task notes/details, assigned person (name + subtle colored initials avatar), priority badge (`Critical` / `High` / `Normal` with refined colors), and pomodoro progress (`completed / target`, e.g., `1 / 3`).
   - Built-in timer controls right on the card: `Start / Pause`, `Reset`, quick duration presets (`25m`, `50m`, `5m`), and a button to mark a focus block complete.
   - Click card (or edit action) to open a clean slide-over / modal editor to update title, notes, assignee, priority, duration, or target pomodoros; hover delete button to remove a card cleanly.

## Verification & Quality Standards
- Update/add unit tests (Vitest) and E2E checks (Playwright if configured) for core interactions: adding/editing/deleting tasks, moving cards across columns, renaming columns, timer start/pause/reset, and theme switching.
- Run `npm run lint`, `npm test`, and `npm run build` and fix any TypeScript, lint, or build errors so the production build succeeds cleanly.
- Keep code modular, clean, and well-structured. Strict rule: never use emojis anywhere in UI, dummy data, code, comments, or documentation.