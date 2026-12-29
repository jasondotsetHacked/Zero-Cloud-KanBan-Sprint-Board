import type { BoardState, Card, ColumnId, Priority } from '../types';
import { applyBlockedBy } from './dependencies';
import { nextCardId, nowIso, touch } from './ids';
import type { QuickAddParse } from './quickAdd';

export function cardsInColumn(board: BoardState, columnId: ColumnId): Card[] {
  return board.cards.filter((card) => card.columnId === columnId);
}

export function moveCard(
  board: BoardState,
  cardId: string,
  toColumn: ColumnId,
  toIndex: number,
): BoardState {
  const moving = board.cards.find((card) => card.id === cardId);
  if (!moving) return board;

  const without = board.cards.filter((card) => card.id !== cardId);
  const columnCards = without.filter((card) => card.columnId === toColumn);
  const others = without.filter((card) => card.columnId !== toColumn);
  const clamped = Math.max(0, Math.min(toIndex, columnCards.length));
  const updated = touch(moving, { columnId: toColumn });
  columnCards.splice(clamped, 0, updated);

  const rebuilt: Card[] = [];
  for (const column of board.columns) {
    if (column.id === toColumn) rebuilt.push(...columnCards);
    else rebuilt.push(...others.filter((card) => card.columnId === column.id));
  }

  return { ...board, cards: rebuilt };
}

export function addCardFromQuickAdd(
  board: BoardState,
  parsed: QuickAddParse,
  columnId: ColumnId = 'backlog',
): { board: BoardState; error: string | null } {
  if (parsed.errors.length > 0) return { board, error: parsed.errors[0] };
  const { id, nextId } = nextCardId(board);
  const stamp = nowIso();
  const card: Card = {
    id,
    title: parsed.title,
    description: '',
    priority: parsed.priority,
    points: parsed.points,
    tags: parsed.tags,
    columnId,
    blockedBy: [],
    createdAt: stamp,
    updatedAt: stamp,
  };

  let cards = [...board.cards, card];
  if (parsed.blockedBy.length > 0) {
    const result = applyBlockedBy(cards, id, parsed.blockedBy);
    if (result.error) return { board, error: result.error };
    cards = result.cards;
  }

  return { board: { ...board, nextId, cards }, error: null };
}

export function updateCard(
  board: BoardState,
  cardId: string,
  patch: Partial<Pick<Card, 'title' | 'description' | 'priority' | 'points' | 'tags' | 'columnId'>>,
): BoardState {
  return {
    ...board,
    cards: board.cards.map((card) => (card.id === cardId ? touch(card, patch) : card)),
  };
}

export function setCardBlockedBy(
  board: BoardState,
  cardId: string,
  blockedBy: string[],
): { board: BoardState; error: string | null } {
  const result = applyBlockedBy(board.cards, cardId, blockedBy);
  if (result.error) return { board, error: result.error };
  return {
    board: {
      ...board,
      cards: result.cards.map((card) =>
        card.id === cardId ? { ...card, updatedAt: nowIso() } : card,
      ),
    },
    error: null,
  };
}

export function deleteCard(board: BoardState, cardId: string): BoardState {
  return {
    ...board,
    cards: board.cards
      .filter((card) => card.id !== cardId)
      .map((card) =>
        card.blockedBy.includes(cardId)
          ? touch(card, { blockedBy: card.blockedBy.filter((id) => id !== cardId) })
          : card,
      ),
  };
}

export function createBlankCard(board: BoardState, columnId: ColumnId): { board: BoardState; card: Card } {
  const { id, nextId } = nextCardId(board);
  const stamp = nowIso();
  const card: Card = {
    id,
    title: 'Untitled card',
    description: '',
    priority: 'P2' as Priority,
    points: 1,
    tags: [],
    columnId,
    blockedBy: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
  return { board: { ...board, nextId, cards: [...board.cards, card] }, card };
}
