import type { Card, ColumnId } from '../types';

export interface CycleResult {
  ok: boolean;
  cycle: string[];
  message: string | null;
}

function indexCards(cards: Card[]): Map<string, Card> {
  return new Map(cards.map((card) => [card.id, card]));
}

/** Walk blockedBy edges. A cycle exists when a card can reach itself. */
export function findCycle(cards: Card[]): string[] | null {
  const byId = indexCards(cards);
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  const dfs = (id: string): string[] | null => {
    if (visiting.has(id)) {
      const start = stack.indexOf(id);
      return start >= 0 ? [...stack.slice(start), id] : [id, id];
    }
    if (visited.has(id) || !byId.has(id)) return null;
    visiting.add(id);
    stack.push(id);
    for (const dep of byId.get(id)?.blockedBy ?? []) {
      const cycle = dfs(dep);
      if (cycle) return cycle;
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };

  for (const card of cards) {
    const cycle = dfs(card.id);
    if (cycle) return cycle;
  }
  return null;
}

export function detectCycle(cards: Card[]): CycleResult {
  const cycle = findCycle(cards);
  if (!cycle) return { ok: true, cycle: [], message: null };
  return {
    ok: false,
    cycle,
    message: `Circular dependency rejected: ${cycle.join(' → ')}`,
  };
}

export function applyBlockedBy(
  cards: Card[],
  cardId: string,
  blockedBy: string[],
): { cards: Card[]; error: string | null } {
  const unique = [...new Set(blockedBy.filter((id) => id !== cardId))];
  const known = new Set(cards.map((card) => card.id));
  const missing = unique.filter((id) => !known.has(id));
  if (missing.length > 0) {
    return { cards, error: `Unknown blocker${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}` };
  }
  if (blockedBy.includes(cardId)) {
    return { cards, error: `Card ${cardId} cannot block itself.` };
  }

  const next = cards.map((card) => (card.id === cardId ? { ...card, blockedBy: unique } : card));
  const cycle = detectCycle(next);
  if (!cycle.ok) return { cards, error: cycle.message };
  return { cards: next, error: null };
}

export function isDone(card: Card): boolean {
  return card.columnId === 'done';
}

export function openBlockers(card: Card, cards: Card[]): Card[] {
  const byId = indexCards(cards);
  return card.blockedBy
    .map((id) => byId.get(id))
    .filter((blocker): blocker is Card => blocker !== undefined && !isDone(blocker));
}

export function isBlocked(card: Card, cards: Card[]): boolean {
  return openBlockers(card, cards).length > 0;
}

export function blockedCount(cards: Card[]): number {
  return cards.filter((card) => isBlocked(card, cards)).length;
}

export function dependentsOf(cardId: string, cards: Card[]): Card[] {
  return cards.filter((card) => card.blockedBy.includes(cardId));
}

export interface DependencyPath {
  focusId: string;
  upstream: Set<string>;
  downstream: Set<string>;
  related: Set<string>;
}

export function dependencyPath(cardId: string, cards: Card[]): DependencyPath {
  const byId = indexCards(cards);
  const upstream = new Set<string>();
  const downstream = new Set<string>();

  const walkUp = (id: string) => {
    const card = byId.get(id);
    if (!card) return;
    for (const dep of card.blockedBy) {
      if (upstream.has(dep)) continue;
      upstream.add(dep);
      walkUp(dep);
    }
  };

  const children = new Map<string, string[]>();
  for (const card of cards) {
    for (const dep of card.blockedBy) {
      const list = children.get(dep) ?? [];
      list.push(card.id);
      children.set(dep, list);
    }
  }

  const walkDown = (id: string) => {
    for (const child of children.get(id) ?? []) {
      if (downstream.has(child)) continue;
      downstream.add(child);
      walkDown(child);
    }
  };

  walkUp(cardId);
  walkDown(cardId);

  const related = new Set<string>([cardId, ...upstream, ...downstream]);
  return { focusId: cardId, upstream, downstream, related };
}

export function wouldCreateCycle(cards: Card[], cardId: string, blockedBy: string[]): CycleResult {
  const next = cards.map((card) =>
    card.id === cardId ? { ...card, blockedBy: [...new Set(blockedBy)] } : card,
  );
  return detectCycle(next);
}

export function columnIsDone(columnId: ColumnId): boolean {
  return columnId === 'done';
}
