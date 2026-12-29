import { describe, expect, it } from 'vitest';
import { parseBoardJson, serializeBoard, validateBoard } from './json';
import { createSampleBoard } from './sample';

describe('portable JSON serialization and validation', () => {
  it('round-trips the sample board', () => {
    const sample = createSampleBoard();
    const parsed = parseBoardJson(serializeBoard(sample));
    expect(parsed.ok).toBe(true);
    expect(parsed.board).toEqual(sample);
  });

  it('rejects invalid JSON with a helpful message', () => {
    const parsed = parseBoardJson('{nope');
    expect(parsed.ok).toBe(false);
    expect(parsed.errors[0]).toMatch(/Could not parse JSON/);
  });

  it('rejects cards with unknown blockers, bad priorities, and cycles', () => {
    const sample = createSampleBoard();
    const unknown = validateBoard({
      ...sample,
      cards: sample.cards.map((card) =>
        card.id === 'KB-8' ? { ...card, blockedBy: ['KB-99'] } : card,
      ),
    });
    expect(unknown.ok).toBe(false);
    expect(unknown.errors.join(' ')).toMatch(/unknown card KB-99/);

    const badPriority = validateBoard({
      ...sample,
      cards: sample.cards.map((card) =>
        card.id === 'KB-1' ? { ...card, priority: 'P9' } : card,
      ),
    });
    expect(badPriority.ok).toBe(false);
    expect(badPriority.errors.join(' ')).toMatch(/priority must be P0/);

    const cyclic = validateBoard({
      ...sample,
      cards: sample.cards.map((card) => {
        if (card.id === 'KB-1') return { ...card, blockedBy: ['KB-2'] };
        return card;
      }),
    });
    expect(cyclic.ok).toBe(false);
    expect(cyclic.errors.join(' ')).toMatch(/Circular dependency/);
  });

  it('rejects a non-object payload', () => {
    const parsed = validateBoard(['nope']);
    expect(parsed.ok).toBe(false);
    expect(parsed.errors[0]).toMatch(/must be an object/);
  });
});
