import { useLayoutEffect, useState } from 'react';
import type { Card } from '../types';

interface Connector {
  from: string;
  to: string;
  d: string;
  active: boolean;
}

interface Props {
  cards: Card[];
  enabled: boolean;
  related: Set<string> | null;
  boardEl: HTMLElement | null;
  layoutKey: string;
}

interface RelRect {
  left: number;
  right: number;
  top: number;
  midX: number;
  midY: number;
}

function relativeRect(board: DOMRect, el: DOMRect): RelRect {
  return {
    left: el.left - board.left,
    right: el.right - board.left,
    top: el.top - board.top,
    midX: el.left - board.left + el.width / 2,
    midY: el.top - board.top + el.height / 2,
  };
}

function isCardVisible(el: HTMLElement): boolean {
  if (el.classList.contains('hidden-filter')) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

function sideBulge(from: RelRect, to: RelRect, boardWidth: number): string {
  const bulgeRight = from.right + 26 < boardWidth - 2;
  const edge = bulgeRight ? from.right : from.left;
  const bulge = bulgeRight ? 22 : -22;
  return `M ${edge} ${from.midY} C ${edge + bulge} ${from.midY}, ${edge + bulge} ${to.midY}, ${edge} ${to.midY}`;
}

function route(
  from: RelRect,
  to: RelRect,
  lane: number,
  boardWidth: number,
  sameColumn: boolean,
): string {
  if (sameColumn || Math.abs(from.midX - to.midX) < 48) {
    return sideBulge(from, to, boardWidth);
  }

  const laneY = Math.max(8, Math.min(from.top, to.top) - 12 - (lane % 4) * 5);
  const targetOnRight = to.midX > from.midX;
  const dropX = targetOnRight ? to.left - 10 : to.right + 10;
  const enterX = targetOnRight ? to.left : to.right;
  const enterY = to.midY + ((lane % 3) - 1) * 5;

  return [
    `M ${from.midX} ${from.top}`,
    `L ${from.midX} ${laneY}`,
    `L ${dropX} ${laneY}`,
    `L ${dropX} ${enterY}`,
    `L ${enterX} ${enterY}`,
  ].join(' ');
}

export function DependencyOverlay({ cards, enabled, related, boardEl, layoutKey }: Props) {
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    if (!enabled || !boardEl) {
      setConnectors([]);
      return;
    }

    const compute = () => {
      const boardRect = boardEl.getBoundingClientRect();
      const width = Math.max(boardEl.clientWidth, boardRect.width);
      const height = Math.max(boardEl.clientHeight, boardRect.height);
      setSize({ w: width, h: height });
      const next: Connector[] = [];
      let lane = 0;
      for (const card of cards) {
        const toEl = boardEl.querySelector<HTMLElement>(`[data-card-id="${card.id}"]`);
        if (!toEl || !isCardVisible(toEl)) continue;
        for (const blockerId of card.blockedBy) {
          const fromEl = boardEl.querySelector<HTMLElement>(`[data-card-id="${blockerId}"]`);
          if (!fromEl || !isCardVisible(fromEl)) continue;
          const from = relativeRect(boardRect, fromEl.getBoundingClientRect());
          const to = relativeRect(boardRect, toEl.getBoundingClientRect());
          const blocker = cards.find((item) => item.id === blockerId);
          const active = !related || (related.has(card.id) && related.has(blockerId));
          next.push({
            from: blockerId,
            to: card.id,
            d: route(from, to, lane, width, blocker?.columnId === card.columnId),
            active,
          });
          lane += 1;
        }
      }
      setConnectors(next);
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(boardEl);
    window.addEventListener('resize', compute);
    boardEl.parentElement?.addEventListener('scroll', compute);
    const frame = window.requestAnimationFrame(compute);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', compute);
      boardEl.parentElement?.removeEventListener('scroll', compute);
    };
  }, [boardEl, cards, enabled, layoutKey, related]);

  if (!enabled) return null;

  return (
    <svg className="overlay" width={size.w} height={size.h} aria-hidden="true">
      <defs>
        <marker id="dep-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#22d3ee" />
        </marker>
        <marker id="dep-arrow-dim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#314556" />
        </marker>
      </defs>
      {connectors.map((connector) => (
        <path
          key={`${connector.from}-${connector.to}`}
          d={connector.d}
          fill="none"
          stroke={connector.active ? '#22d3ee' : '#314556'}
          strokeWidth={connector.active ? 2 : 1.2}
          strokeDasharray={connector.active ? undefined : '4 5'}
          opacity={connector.active ? 0.92 : 0.28}
          markerEnd={connector.active ? 'url(#dep-arrow)' : 'url(#dep-arrow-dim)'}
        />
      ))}
    </svg>
  );
}
