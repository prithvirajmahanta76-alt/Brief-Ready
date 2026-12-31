import React from 'react';
import type { Finding, SourceSpan } from '../engine/types';

interface SourceViewerProps {
  requestText: string;
  findings: Finding[];
  selectedFindingId: string | null;
  activeSpan: SourceSpan | null;
  onSelectFinding: (findingId: string, span: SourceSpan) => void;
  onTextSelection?: (selection: SourceSpan | null) => void;
  onEditRequest: () => void;
}

interface HighlightSegment {
  start: number;
  end: number;
  finding: Finding;
}

/**
 * Builds non-overlapping inline highlights from confirmed and unclear findings
 * so the user sees an editor-style markup directly inside the client's message.
 */
function buildHighlightSegments(requestText: string, findings: Finding[]): HighlightSegment[] {
  const candidates = findings
    .filter(
      (f) =>
        (f.classification === 'confirmed' || f.classification === 'unclear') &&
        f.origin === 'client_request' &&
        f.sourceSpan &&
        f.sourceSpan.startOffset >= 0 &&
        f.sourceSpan.endOffset <= requestText.length &&
        f.sourceSpan.startOffset < f.sourceSpan.endOffset
    )
    .sort((a, b) => {
      const sA = a.sourceSpan!.startOffset;
      const sB = b.sourceSpan!.startOffset;
      if (sA !== sB) return sA - sB;
      // Prefer shorter, more specific spans first
      return (
        a.sourceSpan!.endOffset -
        a.sourceSpan!.startOffset -
        (b.sourceSpan!.endOffset - b.sourceSpan!.startOffset)
      );
    });

  const accepted: HighlightSegment[] = [];
  let cursor = 0;

  for (const f of candidates) {
    const start = f.sourceSpan!.startOffset;
    const end = f.sourceSpan!.endOffset;
    if (start >= cursor) {
      accepted.push({ start, end, finding: f });
      cursor = end;
    }
  }

  return accepted;
}

export const SourceViewer: React.FC<SourceViewerProps> = ({
  requestText,
  findings,
  selectedFindingId,
  activeSpan,
  onSelectFinding,
  onTextSelection,
  onEditRequest,
}) => {
  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onTextSelection) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const container = e.currentTarget;
    const range = sel.getRangeAt(0);
    if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
      return;
    }

    const preRange = document.createRange();
    preRange.selectNodeContents(container);
    preRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = preRange.toString().length;
    const selectedText = range.toString();
    const endOffset = startOffset + selectedText.length;

    if (
      selectedText.trim().length > 0 &&
      requestText.slice(startOffset, endOffset) === selectedText
    ) {
      onTextSelection({ startOffset, endOffset, quote: selectedText });
    }
  };

  const segments = buildHighlightSegments(requestText, findings);

  const renderMarkedUpText = () => {
    if (segments.length === 0) {
      return requestText;
    }

    const nodes: React.ReactNode[] = [];
    let pos = 0;

    segments.forEach((seg, idx) => {
      if (seg.start > pos) {
        nodes.push(requestText.slice(pos, seg.start));
      }
      const isSelected =
        selectedFindingId === seg.finding.id ||
        (activeSpan &&
          activeSpan.startOffset === seg.start &&
          activeSpan.endOffset === seg.end);

      const hlClass =
        seg.finding.classification === 'confirmed' ? 'hl-confirmed' : 'hl-unclear';

      nodes.push(
        <button
          key={`${seg.finding.id}-${idx}`}
          type="button"
          className={`inline-hl ${hlClass} ${isSelected ? 'hl-active' : ''}`}
          data-testid={isSelected ? 'source-highlight' : `hl-${seg.finding.classification}`}
          onClick={() => onSelectFinding(seg.finding.id, seg.finding.sourceSpan!)}
          title={`${seg.finding.classification === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${seg.finding.title}`}
        >
          {requestText.slice(seg.start, seg.end)}
        </button>
      );
      pos = seg.end;
    });

    if (pos < requestText.length) {
      nodes.push(requestText.slice(pos));
    }

    return nodes;
  };

  return (
    <aside className="sticky-pane" aria-labelledby="source-viewer-heading">
      <div className="pane-header">
        <h2 id="source-viewer-heading" className="section-title" style={{ marginBottom: 0 }}>
          Client request
        </h2>
        <button type="button" className="btn btn-outlined btn-sm" onClick={onEditRequest}>
          Edit request
        </button>
      </div>

      <div
        className="source-markup"
        role="region"
        aria-label="Marked-up client request"
        onMouseUp={handleMouseUp}
      >
        {renderMarkedUpText()}
      </div>

      <div className="legend-row">
        <span>
          <span className="inline-hl hl-confirmed" style={{ cursor: 'default' }}>
            Confirmed
          </span>
        </span>
        <span>
          <span className="inline-hl hl-unclear" style={{ cursor: 'default' }}>
            Unclear
          </span>
        </span>
        <span>Click a highlighted phrase to jump to its finding.</span>
      </div>
    </aside>
  );
};
