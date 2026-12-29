import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ColumnId } from '../types';

export interface DragState {
  cardId: string;
  x: number;
  y: number;
  overColumn: ColumnId | null;
  overIndex: number;
}

interface UseBoardDndArgs {
  onDrop: (cardId: string, columnId: ColumnId, index: number) => void;
  onClick: (cardId: string) => void;
}

function columnFromPoint(x: number, y: number): HTMLElement | null {
  const el = document.elementFromPoint(x, y);
  return el?.closest('[data-column]') as HTMLElement | null;
}

function indexFromPoint(columnEl: HTMLElement, y: number, draggingId: string): number {
  const cards = [...columnEl.querySelectorAll<HTMLElement>('[data-card-id]')].filter(
    (card) => card.dataset.cardId !== draggingId,
  );
  for (let i = 0; i < cards.length; i += 1) {
    const rect = cards[i].getBoundingClientRect();
    if (y < rect.top + rect.height / 2) return i;
  }
  return cards.length;
}

export function useBoardDnd({ onDrop, onClick }: UseBoardDndArgs) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const origin = useRef<{ x: number; y: number; cardId: string; moved: boolean } | null>(null);

  const updateDrag = useCallback((next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const start = origin.current;
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 6) return;
      start.moved = true;
      const columnEl = columnFromPoint(event.clientX, event.clientY);
      const overColumn = (columnEl?.dataset.column as ColumnId | undefined) ?? null;
      const overIndex = columnEl ? indexFromPoint(columnEl, event.clientY, start.cardId) : 0;
      updateDrag({
        cardId: start.cardId,
        x: event.clientX,
        y: event.clientY,
        overColumn,
        overIndex,
      });
    };

    const onUp = () => {
      const start = origin.current;
      const current = dragRef.current;
      origin.current = null;
      updateDrag(null);
      if (!start) return;
      if (!start.moved) {
        onClick(start.cardId);
        return;
      }
      if (current?.overColumn) onDrop(start.cardId, current.overColumn, current.overIndex);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [onClick, onDrop, updateDrag]);

  const onCardPointerDown = useCallback((event: ReactPointerEvent, cardId: string) => {
    if (event.button !== 0) return;
    origin.current = { x: event.clientX, y: event.clientY, cardId, moved: false };
  }, []);

  return { drag, onCardPointerDown };
}
