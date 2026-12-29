import { describe, expect, it } from 'vitest';
import { parseMarkdown, serializeMarkdown } from './markdown';
import { createSampleBoard } from './sample';
import type { Card } from '../types';

function portable(card: Card) {
  return {
    id: card.id,
    title: card.title,
    description: card.description,
    priority: card.priority,
    points: card.points,
    tags: card.tags,
    columnId: card.columnId,
    blockedBy: card.blockedBy,
  };
}

describe('Markdown export and round-trip parse', () => {
  it('exports columns as headings and cards as checklist lines', () => {
    const markdown = serializeMarkdown(createSampleBoard());
    expect(markdown).toContain('# Sprint 12 — Zero-Cloud Board');
    expect(markdown).toContain('## Backlog');
    expect(markdown).toContain('## In Progress');
    expect(markdown).toContain('## Blocked / Review');
    expect(markdown).toContain('## Done');
    expect(markdown).toContain('- [x] **KB-1** Lock portable board schema `!P1` `@3pts` `#arch` `#schema`');
    expect(markdown).toContain('`blockedBy:KB-4,KB-6`');
  });

  it('round-trips card fields through Markdown', () => {
    const sample = createSampleBoard();
    const parsed = parseMarkdown(serializeMarkdown(sample));
    expect(parsed.ok).toBe(true);
    expect(parsed.board?.title).toBe(sample.title);
    const byId = (a: Card, b: Card) => a.id.localeCompare(b.id, undefined, { numeric: true });
    expect(parsed.board?.cards.slice().sort(byId).map(portable)).toEqual(
      sample.cards.slice().sort(byId).map(portable),
    );
  });

  it('rejects unknown columns and circular blockers', () => {
    const unknown = parseMarkdown('# Board\n\n## Icebox\n\n- [ ] **KB-1** Mystery `!P2` `@1pts`\n');
    expect(unknown.ok).toBe(false);
    expect(unknown.errors.join(' ')).toMatch(/Unknown column/);

    const cyclic = parseMarkdown(`# Board

## Backlog

- [ ] **KB-1** One \`!P1\` \`@1pts\` \`blockedBy:KB-2\`

## Done

- [x] **KB-2** Two \`!P1\` \`@1pts\` \`blockedBy:KB-1\`
`);
    expect(cyclic.ok).toBe(false);
    expect(cyclic.errors.join(' ')).toMatch(/Circular dependency/);
  });
});
