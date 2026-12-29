import type { BoardState, Card } from '../types';

export function formatCardId(n: number): string {
  return `KB-${n}`;
}

export function parseCardNumber(id: string): number | null {
  const match = /^KB-(\d+)$/.exec(id);
  if (!match) return null;
  return Number(match[1]);
}

export function nextCardId(board: BoardState): { id: string; nextId: number } {
  let n = Math.max(1, board.nextId);
  const used = new Set(board.cards.map((card) => card.id));
  while (used.has(formatCardId(n))) n += 1;
  return { id: formatCardId(n), nextId: n + 1 };
}

export function maxCardNumber(cards: Card[]): number {
  let max = 0;
  for (const card of cards) {
    const n = parseCardNumber(card.id);
    if (n !== null && n > max) max = n;
  }
  return max;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function touch(card: Card, patch: Partial<Card>): Card {
  return { ...card, ...patch, updatedAt: nowIso() };
}
