import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardEditor } from './components/CardEditor';
import { ColumnView } from './components/ColumnView';
import { DependencyOverlay } from './components/DependencyOverlay';
import { Hud } from './components/Hud';
import { QuickAdd } from './components/QuickAdd';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useBoardDnd } from './hooks/useBoardDnd';
import {
  addCardFromQuickAdd,
  cardsInColumn,
  createBlankCard,
  deleteCard,
  moveCard,
  setCardBlockedBy,
  updateCard,
} from './lib/boardOps';
import { dependencyPath } from './lib/dependencies';
import {
  downloadBoard,
  openWithPicker,
  parsePortableFile,
  readDroppedFile,
  saveWithPicker,
  serializeForFile,
  supportsFileSystemAccess,
  type LinkedFile,
} from './lib/fileAccess';
import { EMPTY_FILTER, type BoardFilter } from './lib/filters';
import { parseQuickAdd } from './lib/quickAdd';
import { createEmptyBoard, createSampleBoard } from './lib/sample';
import { loadBoard, saveBoard } from './lib/storage';
import type { BoardState, Card, ColumnId } from './types';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoard());
  const [filter, setFilter] = useState<BoardFilter>(EMPTY_FILTER);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [overlayOn, setOverlayOn] = useState(true);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [linked, setLinked] = useState<LinkedFile | null>(null);
  const [fileSnapshot, setFileSnapshot] = useState<string | null>(null);
  const [fileDrag, setFileDrag] = useState(false);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [boardEl, setBoardEl] = useState<HTMLDivElement | null>(null);

  const persist = useCallback((next: BoardState) => {
    setBoard(next);
    saveBoard(next);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const currentSerialized = useMemo(
    () => serializeForFile(board, linked?.format ?? 'json'),
    [board, linked],
  );
  const dirty = fileSnapshot !== null && currentSerialized !== fileSnapshot;

  const path = focusId ? dependencyPath(focusId, board.cards) : null;
  const related = path?.related ?? null;

  const onDrop = useCallback(
    (cardId: string, columnId: ColumnId, index: number) => {
      persist(moveCard(board, cardId, columnId, index));
    },
    [board, persist],
  );

  const onCardClick = useCallback((cardId: string) => {
    setEditorError(null);
    setEditingId(cardId);
  }, []);

  const { drag, onCardPointerDown } = useBoardDnd({ onDrop, onClick: onCardClick });

  const importText = useCallback(
    (filename: string, text: string, handle: FileSystemFileHandle | null) => {
      const parsed = parsePortableFile(filename, text);
      if (!parsed.ok || !parsed.board) {
        showToast(parsed.errors[0] ?? 'Could not import file.');
        return;
      }
      persist(parsed.board);
      const format = filename.toLowerCase().endsWith('.md') ? 'markdown' : 'json';
      setLinked({ name: filename, handle, format });
      setFileSnapshot(serializeForFile(parsed.board, format));
      showToast(`Loaded ${filename}`);
    },
    [persist, showToast],
  );

  const saveFile = useCallback(async () => {
    try {
      if (supportsFileSystemAccess()) {
        const next = await saveWithPicker(board, linked, linked?.format ?? 'json');
        if (next) {
          setLinked(next);
          setFileSnapshot(serializeForFile(board, next.format));
          showToast(`Saved ${next.name}`);
          return;
        }
      }
      const name = downloadBoard(board, linked?.format ?? 'json');
      setLinked({ name, handle: null, format: linked?.format ?? 'json' });
      setFileSnapshot(serializeForFile(board, linked?.format ?? 'json'));
      showToast(`Downloaded ${name}`);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      showToast(error instanceof Error ? error.message : 'Save failed.');
    }
  }, [board, linked, showToast]);

  const openFile = useCallback(async () => {
    try {
      if (supportsFileSystemAccess()) {
        const opened = await openWithPicker();
        if (!opened) return;
        importText(opened.file.name, opened.text, opened.file.handle);
        return;
      }
      fileInputRef.current?.click();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      showToast(error instanceof Error ? error.message : 'Open failed.');
    }
  }, [importText, showToast]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveFile();
        return;
      }
      if (event.key === 'Escape') {
        setQuickOpen(false);
        setShortcutsOpen(false);
        setEditingId(null);
        setFocusId(null);
        setEditorError(null);
        setQuickError(null);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        return;
      }
      if (isTypingTarget(event.target) || quickOpen || shortcutsOpen || editingId) return;
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        setQuickError(null);
        setQuickOpen(true);
      } else if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingId, quickOpen, saveFile, shortcutsOpen]);

  useEffect(() => {
    const onDragOver = (event: DragEvent) => {
      if (![...(event.dataTransfer?.types ?? [])].includes('Files')) return;
      event.preventDefault();
      setFileDrag(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget) return;
      setFileDrag(false);
    };
    const onDropFile = async (event: DragEvent) => {
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      event.preventDefault();
      setFileDrag(false);
      const dropped = await readDroppedFile(file);
      importText(dropped.name, dropped.text, null);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDropFile);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDropFile);
    };
  }, [importText]);

  const editing = board.cards.find((card) => card.id === editingId) ?? null;
  const ghost = drag ? board.cards.find((card) => card.id === drag.cardId) : null;

  const handleQuickSubmit = (value: string) => {
    const parsed = parseQuickAdd(value);
    const result = addCardFromQuickAdd(board, parsed, 'backlog');
    if (result.error) {
      setQuickError(result.error);
      return;
    }
    persist(result.board);
    setQuickOpen(false);
    setQuickError(null);
    showToast(`Added ${result.board.cards.at(-1)?.id ?? 'card'}`);
  };

  const handleEditorSave = (patch: {
    title: string;
    description: string;
    priority: Card['priority'];
    points: number;
    tags: string[];
    columnId: ColumnId;
    blockedBy: string[];
  }) => {
    if (!editing) return;
    let next = updateCard(board, editing.id, {
      title: patch.title,
      description: patch.description,
      priority: patch.priority,
      points: patch.points,
      tags: patch.tags,
    });
    if (patch.columnId !== editing.columnId) {
      next = moveCard(next, editing.id, patch.columnId, cardsInColumn(next, patch.columnId).length);
    }
    const deps = setCardBlockedBy(next, editing.id, patch.blockedBy);
    if (deps.error) {
      setEditorError(deps.error);
      return;
    }
    persist(deps.board);
    setEditingId(null);
    setEditorError(null);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="kicker">Zero-cloud · local only</div>
          <input
            className="board-title"
            value={board.title}
            onChange={(event) => persist({ ...board, title: event.target.value })}
            aria-label="Board title"
          />
          <div className="file-meta">
            <span className="pill">{linked ? linked.name : 'localStorage'}</span>
            <span className={`pill ${dirty ? 'dirty' : 'saved'}`}>
              {linked ? (dirty ? 'dirty' : 'saved') : 'auto-saved'}
            </span>
            <span className="pill">{supportsFileSystemAccess() ? 'FS Access API' : 'download fallback'}</span>
          </div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => void openFile()}>
            Open file
          </button>
          <button type="button" className="btn primary" onClick={() => void saveFile()}>
            Save file
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              downloadBoard(board, 'json');
              showToast('Exported sprint-board.json');
            }}
          >
            Export JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              downloadBoard(board, 'markdown');
              showToast('Exported sprint-board.md');
            }}
          >
            Export MD
          </button>
          <button
            type="button"
            className={`btn ${overlayOn ? 'active' : ''}`}
            onClick={() => setOverlayOn((value) => !value)}
          >
            {overlayOn ? 'Links on' : 'Links off'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              persist(createSampleBoard());
              setLinked(null);
              setFileSnapshot(null);
              showToast('Sample sprint restored');
            }}
          >
            Reset sample
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              persist(createEmptyBoard());
              setLinked(null);
              setFileSnapshot(null);
              showToast('Board cleared');
            }}
          >
            Clear board
          </button>
        </div>
      </header>

      <Hud cards={board.cards} filter={filter} onFilter={setFilter} searchRef={searchRef} />

      <div className="board-wrap">
        <div className="board" ref={setBoardEl}>
          <DependencyOverlay
            cards={board.cards}
            enabled={overlayOn || Boolean(path)}
            related={related}
            boardEl={boardEl}
            layoutKey={`${filter.query}|${filter.priority}|${filter.tag}|${filter.blockedOnly}|${drag?.cardId ?? ''}|${drag?.overColumn ?? ''}|${drag?.overIndex ?? ''}`}
          />
          {board.columns.map((column) => (
            <ColumnView
              key={column.id}
              column={column}
              cards={cardsInColumn(board, column.id)}
              allCards={board.cards}
              filter={filter}
              drag={drag}
              related={related}
              path={path}
              onPointerDown={onCardPointerDown}
              onFocusPath={setFocusId}
              onAdd={(columnId) => {
                const created = createBlankCard(board, columnId);
                persist(created.board);
                setEditingId(created.card.id);
              }}
            />
          ))}
        </div>
      </div>

      <footer className="hintbar">
        <div>
          <kbd>N</kbd> quick-add · <kbd>/</kbd> filter · <kbd>?</kbd> shortcuts · <kbd>⌘/Ctrl</kbd>+
          <kbd>S</kbd> save · <kbd>Esc</kbd> close
        </div>
        <div>Drop a .json or .md board file onto this window · no servers, no tracking</div>
      </footer>

      {ghost && drag ? (
        <div className="card ghost elevated" style={{ left: drag.x + 12, top: drag.y + 12 }}>
          <div className="card-top">
            <span className="card-id">{ghost.id}</span>
            <span className={`prio ${ghost.priority}`}>{ghost.priority}</span>
          </div>
          <h3>{ghost.title}</h3>
        </div>
      ) : null}

      {editing ? (
        <CardEditor
          card={editing}
          cards={board.cards}
          columns={board.columns}
          error={editorError}
          onClose={() => {
            setEditingId(null);
            setEditorError(null);
          }}
          onSave={handleEditorSave}
          onDelete={() => {
            persist(deleteCard(board, editing.id));
            setEditingId(null);
          }}
        />
      ) : null}

      {quickOpen ? (
        <QuickAdd error={quickError} onClose={() => setQuickOpen(false)} onSubmit={handleQuickSubmit} />
      ) : null}

      {shortcutsOpen ? <ShortcutsModal onClose={() => setShortcutsOpen(false)} /> : null}

      {fileDrag ? <div className="drop-banner">Drop JSON or Markdown board file to import</div> : null}
      {toast ? <div className="toast">{toast}</div> : null}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.md,.markdown,application/json,text/markdown"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          importText(file.name, await file.text(), null);
        }}
      />
    </div>
  );
}
