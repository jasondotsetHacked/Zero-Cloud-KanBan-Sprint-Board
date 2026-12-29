import type { PointerEvent } from 'react';
import type { Card, Column } from '../types';
import { cardMatchesFilter, type BoardFilter } from '../lib/filters';
import type { DragState } from '../hooks/useBoardDnd';
import { CardView } from './CardView';

interface Props {
  column: Column;
  cards: Card[];
  allCards: Card[];
  filter: BoardFilter;
  drag: DragState | null;
  related: Set<string> | null;
  path: { focusId: string; upstream: Set<string>; downstream: Set<string> } | null;
  onPointerDown: (event: PointerEvent, cardId: string) => void;
  onFocusPath: (cardId: string | null) => void;
  onAdd: (columnId: Column['id']) => void;
}

export function ColumnView({
  column,
  cards,
  allCards,
  filter,
  drag,
  related,
  path,
  onPointerDown,
  onFocusPath,
  onAdd,
}: Props) {
  const points = cards.reduce((sum, card) => sum + card.points, 0);
  const dropTarget = drag?.overColumn === column.id;
  const visible = cards.filter((card) => cardMatchesFilter(card, allCards, filter));

  return (
    <section
      className={`column ${dropTarget ? 'drop-target' : ''}`}
      data-column={column.id}
      aria-label={column.title}
    >
      <header className="column-head">
        <h2>{column.title}</h2>
        <div className="badges">
          <span className="badge">{cards.length} WIP</span>
          <span className="badge">{points} pts</span>
          <button type="button" className="btn" onClick={() => onAdd(column.id)}>
            +
          </button>
        </div>
      </header>
      <div className="column-body">
        {visible.length === 0 && !dropTarget ? <div className="empty">No cards</div> : null}
        {cards.map((card, index) => {
          const hidden = !cardMatchesFilter(card, allCards, filter);
          const dimmed = Boolean(related && !related.has(card.id));
          let pathRole: 'focus' | 'up' | 'down' | null = null;
          if (path?.focusId === card.id) pathRole = 'focus';
          else if (path?.upstream.has(card.id)) pathRole = 'up';
          else if (path?.downstream.has(card.id)) pathRole = 'down';
          return (
            <div key={card.id}>
              <div className={`drop-line ${dropTarget && drag?.overIndex === index ? 'active' : ''}`} />
              <CardView
                card={card}
                cards={allCards}
                dragging={drag?.cardId === card.id}
                dimmed={dimmed}
                pathRole={pathRole}
                hidden={hidden}
                onPointerDown={onPointerDown}
                onFocusPath={onFocusPath}
              />
            </div>
          );
        })}
        <div
          className={`drop-line ${dropTarget && drag?.overIndex === cards.length ? 'active' : ''}`}
        />
      </div>
    </section>
  );
}
