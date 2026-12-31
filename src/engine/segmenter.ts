import type { TextSegment } from './types';

/**
 * Splits raw client request text into sentence/clause segments while preserving
 * exact UTF-16 character offsets into the original string.
 * Invariant: requestText.slice(seg.startOffset, seg.endOffset) === seg.text
 */
export function segmentRequestText(requestText: string): TextSegment[] {
  if (!requestText || !requestText.trim()) {
    return [];
  }

  const segments: TextSegment[] = [];
  // Match non-empty chunks separated by sentence-ending punctuation, semicolons, or newlines
  const regex = /[^.!?\r\n;]+(?:[.!?]+)?/g;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = regex.exec(requestText)) !== null) {
    const raw = match[0];
    const leadingSpaces = raw.length - raw.trimStart().length;
    const trailingSpaces = raw.length - raw.trimEnd().length;
    const trimmed = raw.trim();

    if (trimmed.length === 0) {
      continue;
    }

    const startOffset = match.index + leadingSpaces;
    const endOffset = match.index + raw.length - trailingSpaces;

    segments.push({
      id: `seg-${index++}`,
      text: requestText.slice(startOffset, endOffset),
      startOffset,
      endOffset,
    });
  }

  return segments;
}
