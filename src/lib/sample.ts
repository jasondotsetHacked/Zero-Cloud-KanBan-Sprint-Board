import { DEFAULT_COLUMNS, type BoardState } from '../types';

const T0 = '2026-12-20T09:00:00.000Z';
const T1 = '2026-12-22T14:30:00.000Z';
const T2 = '2026-12-24T11:15:00.000Z';
const T3 = '2026-12-27T16:45:00.000Z';

export function createSampleBoard(): BoardState {
  return {
    version: 1,
    title: 'Sprint 12 — Zero-Cloud Board',
    nextId: 9,
    columns: DEFAULT_COLUMNS.map((column) => ({ ...column })),
    cards: [
      {
        id: 'KB-1',
        title: 'Lock portable board schema',
        description: 'Define the JSON and Markdown shapes so a sprint can live in one git-tracked file.',
        priority: 'P1',
        points: 3,
        tags: ['arch', 'schema'],
        columnId: 'done',
        blockedBy: [],
        createdAt: T0,
        updatedAt: T1,
      },
      {
        id: 'KB-2',
        title: 'Ship Markdown round-trip parser',
        description: 'Export columns as ## headings and cards as checklist lines, then parse them back without data loss.',
        priority: 'P1',
        points: 5,
        tags: ['parser', 'markdown'],
        columnId: 'done',
        blockedBy: ['KB-1'],
        createdAt: T0,
        updatedAt: T2,
      },
      {
        id: 'KB-3',
        title: 'Fix auth race on token refresh',
        description: 'Two tabs refresh at once and clobber the session. Serialize refresh and retry the original request.',
        priority: 'P0',
        points: 8,
        tags: ['backend', 'auth'],
        columnId: 'in-progress',
        blockedBy: [],
        createdAt: T1,
        updatedAt: T3,
      },
      {
        id: 'KB-4',
        title: 'Wire sprint HUD progress bar',
        description: 'Show total points, completed points, active blockers, and cycle-free status in the top HUD.',
        priority: 'P2',
        points: 3,
        tags: ['ui', 'hud'],
        columnId: 'in-progress',
        blockedBy: ['KB-2'],
        createdAt: T1,
        updatedAt: T3,
      },
      {
        id: 'KB-5',
        title: 'Add File System Access save/open',
        description: 'Use showOpenFilePicker / showSaveFilePicker when the browser supports them; otherwise fall back to download and upload.',
        priority: 'P2',
        points: 5,
        tags: ['fs', 'browser'],
        columnId: 'backlog',
        blockedBy: ['KB-1'],
        createdAt: T2,
        updatedAt: T2,
      },
      {
        id: 'KB-6',
        title: 'Review cycle-detection tests',
        description: 'QA pass on circular blockedBy graphs. This card stays blocked until the auth race is closed.',
        priority: 'P1',
        points: 2,
        tags: ['qa', 'deps'],
        columnId: 'blocked-review',
        blockedBy: ['KB-3'],
        createdAt: T2,
        updatedAt: T3,
      },
      {
        id: 'KB-7',
        title: 'Write local-run README',
        description: 'Document keyboard quick-add syntax, portable file formats, and npm install && npm run dev.',
        priority: 'P3',
        points: 1,
        tags: ['docs'],
        columnId: 'backlog',
        blockedBy: [],
        createdAt: T2,
        updatedAt: T2,
      },
      {
        id: 'KB-8',
        title: 'Cut sprint demo and open PR',
        description: 'Blocked until HUD wiring and cycle-test review both land.',
        priority: 'P0',
        points: 2,
        tags: ['ship'],
        columnId: 'backlog',
        blockedBy: ['KB-4', 'KB-6'],
        createdAt: T3,
        updatedAt: T3,
      },
    ],
  };
}

export function createEmptyBoard(): BoardState {
  return {
    version: 1,
    title: 'Untitled Sprint',
    nextId: 1,
    columns: DEFAULT_COLUMNS.map((column) => ({ ...column })),
    cards: [],
  };
}
