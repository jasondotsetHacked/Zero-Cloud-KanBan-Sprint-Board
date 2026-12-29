# Zero-Cloud KanBan & Sprint Board

A silky drag-and-drop Kanban board that lives entirely in the browser. The whole sprint is a single portable JSON or Markdown file — no backend, no cloud, no tracking.

Built for the setHacked Blitz prompt: *Build a silky drag-and-drop Kanban board backed by a single portable JSON/Markdown file with dependency links and keyboard quick-add.*

## Features

- Four sprint columns: **Backlog**, **In Progress**, **Blocked / Review**, **Done**, each with WIP count and story-point totals
- Pointer drag-and-drop across columns and reordering inside a column, with drop-zone indicators and a lifted drag ghost
- Cards carry `id`, `title`, `description`, `priority` (`P0`–`P3`), `points`, `tags`, `columnId`, `blockedBy`, `createdAt`, `updatedAt`
- Click a card to edit details, manage **Blocked By** links, or delete it
- Cycle detection rejects circular `blockedBy` graphs with a clear message
- Unfinished blockers show a **Blocked · N** badge; hover or click highlights the upstream + downstream path and dims the rest of the board
- Toggleable SVG dependency connector overlay
- Keyboard quick-add and shortcuts (`N`, `/`, `?`, `Esc`, `Cmd/Ctrl+S`)
- `localStorage` auto-save, sample sprint seed, reset / clear controls
- JSON and Markdown export/import with schema validation
- File System Access API open/save when the browser supports it, with download/upload fallback
- Sprint HUD: total points, completed points + progress bar, active blockers, cycle-free status, search/filter

## Run locally

```bash
npm install && npm run dev
```

Then open the URL Vite prints (default `http://127.0.0.1:5173`).

```bash
npm test
npx tsc --noEmit
npm run build
```

## Keyboard quick-add syntax

Press `N` (outside an input) and type a line like:

```text
Fix auth race #backend !P0 @3pts >KB-1
```

| Token | Meaning |
| --- | --- |
| `#backend` | Tag |
| `!P0` … `!P3` | Priority |
| `@3pts` or `@3` | Story points |
| `>KB-1` | Blocked by card `KB-1` |

The remaining words become the title. New cards land in **Backlog**.

Other shortcuts:

- `/` focus search
- `?` shortcut help
- `Esc` close modal / clear highlight
- `Cmd/Ctrl+S` save the linked file (or download)

## Portable JSON

```json
{
  "version": 1,
  "title": "Sprint 12 — Zero-Cloud Board",
  "nextId": 9,
  "columns": [
    { "id": "backlog", "title": "Backlog" },
    { "id": "in-progress", "title": "In Progress" },
    { "id": "blocked-review", "title": "Blocked / Review" },
    { "id": "done", "title": "Done" }
  ],
  "cards": [
    {
      "id": "KB-1",
      "title": "Lock portable board schema",
      "description": "Define the JSON and Markdown shapes.",
      "priority": "P1",
      "points": 3,
      "tags": ["arch", "schema"],
      "columnId": "done",
      "blockedBy": [],
      "createdAt": "2026-12-20T09:00:00.000Z",
      "updatedAt": "2026-12-22T14:30:00.000Z"
    }
  ]
}
```

Import validates version, IDs, priorities, points, tags, column IDs, blocker references, and cycles.

## Portable Markdown

The same board can live in one `.md` file in any git repo:

```md
# Sprint 12 — Zero-Cloud Board

<!-- zc-kanban:v1 nextId=9 -->

## Backlog

- [ ] **KB-8** Cut sprint demo and open PR `!P0` `@2pts` `#ship` `blockedBy:KB-4,KB-6`
  Blocked until HUD wiring and cycle-test review both land.

## Done

- [x] **KB-1** Lock portable board schema `!P1` `@3pts` `#arch` `#schema`
  Define the JSON and Markdown shapes so a sprint can live in one git-tracked file.
```

Columns are `##` headings. Cards are checklist lines. Indented lines under a card are the description. Markdown round-trip restores titles, tokens, columns, descriptions, and `blockedBy` links.

Drop a `.json` or `.md` file onto the window to import it.

## Architecture

- **React + TypeScript + Vite** — static SPA, zero server
- **`src/lib`** — pure functions for JSON/Markdown, cycle detection, blocked status, quick-add parsing, and board mutations (covered by Vitest)
- **`src/components`** — HUD, columns, cards, editor, quick-add, SVG overlay
- **Persistence** — every edit writes `localStorage`; Open/Save uses `showOpenFilePicker` / `showSaveFilePicker` when available
- **No secrets, no analytics, no network calls** after the static assets load

## License

MIT
