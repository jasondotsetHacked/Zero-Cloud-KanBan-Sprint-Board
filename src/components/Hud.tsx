import type { RefObject } from 'react';
import { PRIORITIES, type Card, type Priority } from '../types';
import { blockedCount, detectCycle } from '../lib/dependencies';
import { collectTags, sprintStats, type BoardFilter } from '../lib/filters';

interface Props {
  cards: Card[];
  filter: BoardFilter;
  onFilter: (filter: BoardFilter) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}

export function Hud({ cards, filter, onFilter, searchRef }: Props) {
  const stats = sprintStats(cards);
  const blockers = blockedCount(cards);
  const cycle = detectCycle(cards);
  const tags = collectTags(cards);

  return (
    <section className="hud" aria-label="Sprint HUD">
      <div className="stat">
        <div className="label">Total points</div>
        <div className="value">{stats.totalPoints}</div>
        <div className="sub">{cards.length} cards on the board</div>
      </div>
      <div className="stat">
        <div className="label">Completed</div>
        <div className="value">{stats.completedPoints} pts</div>
        <div className="progress" aria-hidden="true">
          <span style={{ width: `${stats.progress}%` }} />
        </div>
        <div className="sub">{stats.progress}% of sprint points done</div>
      </div>
      <div className="stat">
        <div className="label">Active blockers</div>
        <div className="value" style={{ color: blockers ? 'var(--amber)' : 'var(--emerald)' }}>
          {blockers}
        </div>
        <div className="sub">cards waiting on unfinished work</div>
      </div>
      <div className="stat">
        <div className="label">Dependencies</div>
        <div className="value" style={{ color: cycle.ok ? 'var(--emerald)' : 'var(--rose)' }}>
          {cycle.ok ? 'Cycle-free' : 'Cycle'}
        </div>
        <div className="sub">{cycle.ok ? 'blockedBy graph is a DAG' : cycle.message}</div>
      </div>
      <div className="stat">
        <div className="label">Search / filter</div>
        <div className="filters">
          <input
            ref={searchRef}
            value={filter.query}
            placeholder="Filter  /"
            onChange={(event) => onFilter({ ...filter, query: event.target.value })}
            aria-label="Search cards"
          />
          <select
            value={filter.priority}
            onChange={(event) =>
              onFilter({ ...filter, priority: event.target.value as Priority | 'all' })
            }
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <select
            value={filter.tag}
            onChange={(event) => onFilter({ ...filter, tag: event.target.value })}
            aria-label="Filter by tag"
          >
            <option value="all">All tags</option>
            {tags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`btn ${filter.blockedOnly ? 'active' : ''}`}
            onClick={() => onFilter({ ...filter, blockedOnly: !filter.blockedOnly })}
          >
            Blocked only
          </button>
        </div>
      </div>
    </section>
  );
}
