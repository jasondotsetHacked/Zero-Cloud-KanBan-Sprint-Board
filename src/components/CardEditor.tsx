import { useMemo, useState } from 'react';
import { PRIORITIES, type Card, type Column, type Priority } from '../types';

interface Props {
  card: Card;
  cards: Card[];
  columns: Column[];
  error: string | null;
  onClose: () => void;
  onSave: (patch: {
    title: string;
    description: string;
    priority: Priority;
    points: number;
    tags: string[];
    columnId: Card['columnId'];
    blockedBy: string[];
  }) => void;
  onDelete: () => void;
}

export function CardEditor({ card, cards, columns, error, onClose, onSave, onDelete }: Props) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [priority, setPriority] = useState<Priority>(card.priority);
  const [points, setPoints] = useState(card.points);
  const [tags, setTags] = useState(card.tags.join(', '));
  const [columnId, setColumnId] = useState(card.columnId);
  const [blockedBy, setBlockedBy] = useState<string[]>(card.blockedBy);

  const others = useMemo(() => cards.filter((item) => item.id !== card.id), [card.id, cards]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-labelledby="edit-card-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="edit-card-title">
          Edit {card.id}
        </h2>
        {error ? <div className="error">{error}</div> : null}
        <div className="field">
          <label htmlFor="card-title">Title</label>
          <input id="card-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="card-desc">Description</label>
          <textarea
            id="card-desc"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="card-priority">Priority</label>
            <select
              id="card-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority)}
            >
              {PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="card-points">Points</label>
            <input
              id="card-points"
              type="number"
              min={0}
              max={100}
              value={points}
              onChange={(event) => setPoints(Number(event.target.value))}
            />
          </div>
          <div className="field">
            <label htmlFor="card-column">Column</label>
            <select
              id="card-column"
              value={columnId}
              onChange={(event) => setColumnId(event.target.value as Card['columnId'])}
            >
              {columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.title}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="card-tags">Tags (comma separated)</label>
          <input id="card-tags" value={tags} onChange={(event) => setTags(event.target.value)} />
        </div>
        <div className="field">
          <label>Blocked by</label>
          <div className="dep-list">
            {others.length === 0 ? <div className="empty">No other cards</div> : null}
            {others.map((item) => (
              <label key={item.id}>
                <input
                  type="checkbox"
                  checked={blockedBy.includes(item.id)}
                  onChange={(event) => {
                    setBlockedBy((current) =>
                      event.target.checked
                        ? [...current, item.id]
                        : current.filter((id) => id !== item.id),
                    );
                  }}
                />
                <span className="mono">{item.id}</span> {item.title}
              </label>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn danger" onClick={onDelete}>
            Delete
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                onSave({
                  title: title.trim() || card.title,
                  description,
                  priority,
                  points: Number.isInteger(points) ? Math.max(0, Math.min(100, points)) : card.points,
                  tags: tags
                    .split(',')
                    .map((tag) => tag.trim().toLowerCase())
                    .filter(Boolean),
                  columnId,
                  blockedBy,
                })
              }
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
