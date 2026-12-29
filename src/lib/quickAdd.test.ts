import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from './quickAdd';

describe('quick-add inline token parser', () => {
  it('parses the documented example', () => {
    const parsed = parseQuickAdd('Fix auth race #backend !P0 @3pts >KB-1');
    expect(parsed.errors).toEqual([]);
    expect(parsed.title).toBe('Fix auth race');
    expect(parsed.tags).toEqual(['backend']);
    expect(parsed.priority).toBe('P0');
    expect(parsed.points).toBe(3);
    expect(parsed.blockedBy).toEqual(['KB-1']);
  });

  it('accepts tokens in any order and @3 without pts', () => {
    const parsed = parseQuickAdd('!p1 @5 #UI Wire HUD >kb-2 #hud');
    expect(parsed.errors).toEqual([]);
    expect(parsed.title).toBe('Wire HUD');
    expect(parsed.priority).toBe('P1');
    expect(parsed.points).toBe(5);
    expect(parsed.tags).toEqual(['ui', 'hud']);
    expect(parsed.blockedBy).toEqual(['KB-2']);
  });

  it('requires a title and flags invalid tags', () => {
    expect(parseQuickAdd('!P0 @2pts').errors[0]).toMatch(/Title is required/);
    expect(parseQuickAdd('Hello #!!!').errors.join(' ')).toMatch(/Invalid tag/);
  });
});
