import type { PointerEvent } from 'react';
import type { Card } from '../types';
import { isBlocked, openBlockers } from '../lib/dependencies';

interface Props {
  card: Card;
  cards: Card[];
  dragging: boolean;
  dimmed: boolean;
  pathRole: 'focus' | 'up' | 'down' | null;
  hidden: boolean;
  onPointerDown: (event: PointerEvent, cardId: string) => void;
  onFocusPath: (cardId: string | null) => void;
}

export function CardView({
  card,
  cards,
  dragging,
  dimmed,
  pathRole,
  hidden,
  onPointerDown,
  onFocusPath,
}: Props) {
  const remaining = openBlockers(card, cards);
  const blocked = isBlocked(card, cards);
  const className = [
    'card',
    dragging ? 'dragging' : '',
    dimmed ? 'dimmed' : '',
    pathRole === 'focus' ? 'path-focus' : '',
    pathRole === 'up' ? 'path-up' : '',
    pathRole === 'down' ? 'path-down' : '',
    hidden ? 'hidden-filter' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={className}
      data-card-id={card.id}
      onPointerDown={(event) => onPointerDown(event, card.id)}
      onMouseEnter={() => {
        if (blocked) onFocusPath(card.id);
      }}
      onMouseLeave={() => onFocusPath(null)}
    >
      <div className="card-top">
        <span className="card-id">{card.id}</span>
        <span className={`prio ${card.priority}`}>{card.priority}</span>
        <span className="pts">@{card.points}pts</span>
        {blocked ? (
          <button
            type="button"
            className="blocked-badge"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onFocusPath(card.id);
            }}
          >
            Blocked · {remaining.length}
          </button>
        ) : null}
      </div>
      <h3>{card.title}</h3>
      {card.tags.length > 0 ? (
        <div className="card-tags">
          {card.tags.map((tag) => (
            <span className="tag" key={tag}>
              #{tag}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
