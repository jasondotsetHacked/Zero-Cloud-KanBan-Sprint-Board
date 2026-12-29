import { describe, expect, it } from 'vitest';
import {
  applyBlockedBy,
  blockedCount,
  dependencyPath,
  detectCycle,
  isBlocked,
  openBlockers,
  wouldCreateCycle,
} from './dependencies';
import { createSampleBoard } from './sample';

describe('dependency cycle detection', () => {
  it('accepts the sample DAG', () => {
    const result = detectCycle(createSampleBoard().cards);
    expect(result.ok).toBe(true);
  });

  it('rejects a direct cycle with a readable path', () => {
    const cards = createSampleBoard().cards.map((card) => {
      if (card.id === 'KB-1') return { ...card, blockedBy: ['KB-2'] };
      return card;
    });
    const result = detectCycle(cards);
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/KB-1/);
    expect(result.message).toMatch(/KB-2/);
  });

  it('refuses to apply blockedBy that would cycle or self-block', () => {
    const cards = createSampleBoard().cards;
    const self = applyBlockedBy(cards, 'KB-3', ['KB-3']);
    expect(self.error).toMatch(/cannot block itself/);

    const cycle = wouldCreateCycle(cards, 'KB-3', ['KB-6']);
    expect(cycle.ok).toBe(false);
    expect(cycle.message).toMatch(/Circular dependency rejected/);
  });
});

describe('blocked-status computation', () => {
  it('counts only unfinished blockers', () => {
    const cards = createSampleBoard().cards;
    const kb4 = cards.find((card) => card.id === 'KB-4')!;
    const kb5 = cards.find((card) => card.id === 'KB-5')!;
    const kb6 = cards.find((card) => card.id === 'KB-6')!;
    const kb8 = cards.find((card) => card.id === 'KB-8')!;

    expect(openBlockers(kb4, cards)).toHaveLength(0);
    expect(isBlocked(kb4, cards)).toBe(false);
    expect(isBlocked(kb5, cards)).toBe(false);
    expect(openBlockers(kb6, cards).map((card) => card.id)).toEqual(['KB-3']);
    expect(openBlockers(kb8, cards).map((card) => card.id)).toEqual(['KB-4', 'KB-6']);
    expect(blockedCount(cards)).toBe(2);
  });

  it('collects the upstream and downstream path', () => {
    const path = dependencyPath('KB-6', createSampleBoard().cards);
    expect([...path.upstream]).toEqual(['KB-3']);
    expect([...path.downstream]).toEqual(['KB-8']);
    expect(path.related.has('KB-6')).toBe(true);
    expect(path.related.has('KB-1')).toBe(false);
  });
});
