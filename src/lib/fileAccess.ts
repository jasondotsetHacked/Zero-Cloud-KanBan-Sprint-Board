import { parseBoardJson, serializeBoard, type ParseResult } from './json';
import { detectPortableFormat, parseMarkdown, serializeMarkdown } from './markdown';
import type { BoardState } from '../types';

export interface LinkedFile {
  name: string;
  handle: FileSystemFileHandle | null;
  format: 'json' | 'markdown';
}

const PICKER_TYPES = [
  {
    description: 'Kanban board',
    accept: {
      'application/json': ['.json'],
      'text/markdown': ['.md', '.markdown'],
    },
  },
];

export function supportsFileSystemAccess(): boolean {
  return typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function';
}

export function parsePortableFile(filename: string, text: string): ParseResult {
  const format = detectPortableFormat(filename, text);
  return format === 'json' ? parseBoardJson(text) : parseMarkdown(text);
}

export function serializeForFile(board: BoardState, format: 'json' | 'markdown'): string {
  return format === 'markdown' ? serializeMarkdown(board) : serializeBoard(board);
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function openWithPicker(): Promise<{ file: LinkedFile; text: string } | null> {
  if (!window.showOpenFilePicker) return null;
  const [handle] = await window.showOpenFilePicker({
    multiple: false,
    types: PICKER_TYPES,
  });
  const file = await handle.getFile();
  const text = await file.text();
  const format = detectPortableFormat(file.name, text);
  return { file: { name: file.name, handle, format }, text };
}

export async function saveWithPicker(
  board: BoardState,
  linked: LinkedFile | null,
  format: 'json' | 'markdown',
): Promise<LinkedFile | null> {
  const text = serializeForFile(board, format);
  if (linked?.handle) {
    const permission = linked.handle.requestPermission
      ? await linked.handle.requestPermission({ mode: 'readwrite' })
      : 'granted';
    if (permission === 'granted') {
      const writable = await linked.handle.createWritable();
      await writable.write(text);
      await writable.close();
      return linked;
    }
  }

  if (!window.showSaveFilePicker) return null;
  const suggestedName =
    linked?.name ?? (format === 'markdown' ? 'sprint-board.md' : 'sprint-board.json');
  const handle = await window.showSaveFilePicker({
    suggestedName,
    types: PICKER_TYPES,
  });
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
  const nextFormat = detectPortableFormat(handle.name, text);
  return { name: handle.name, handle, format: nextFormat };
}

export function downloadBoard(board: BoardState, format: 'json' | 'markdown'): string {
  const filename = format === 'markdown' ? 'sprint-board.md' : 'sprint-board.json';
  const mime = format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8';
  downloadText(filename, serializeForFile(board, format), mime);
  return filename;
}

export async function readDroppedFile(file: File): Promise<{ name: string; text: string }> {
  return { name: file.name, text: await file.text() };
}
