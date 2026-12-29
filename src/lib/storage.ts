import { STORAGE_KEY, type BoardState } from '../types';
import { parseBoardJson, serializeBoard, validateBoard } from './json';
import { createSampleBoard } from './sample';

export function loadBoard(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleBoard();
    const parsed = parseBoardJson(raw);
    if (parsed.ok && parsed.board) return parsed.board;
    const fallback = validateBoard(JSON.parse(raw) as unknown);
    if (fallback.ok && fallback.board) return fallback.board;
    return createSampleBoard();
  } catch {
    return createSampleBoard();
  }
}

export function saveBoard(board: BoardState): void {
  localStorage.setItem(STORAGE_KEY, serializeBoard(board));
}

export function clearBoardStorage(): void {
  localStorage.removeItem(STORAGE_KEY);
}
