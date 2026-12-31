import React from 'react';
import type { EvidenceLockReport, SourceSpan } from '../engine/types';

interface SourceViewerProps {
  requestText: string;
  activeSpan: SourceSpan | null;
  evidenceLock: EvidenceLockReport;
  onTextSelection?: (selection: { startOffset: number; endOffset: number; quote: string } | null) => void;
  onEditRequest: () => void;
}

export const SourceViewer: React.FC<SourceViewerProps> = ({
  requestText,
  activeSpan,
  evidenceLock,
  onTextSelection,
  onEditRequest,
}) => {
  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onTextSelection) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      return;
    }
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

  const renderHighlightedText = () => {
    if (!activeSpan) {
      return requestText;
    }

    const { startOffset, endOffset } = activeSpan;
    if (startOffset < 0 || endOffset > requestText.length || startOffset >= endOffset) {
      return requestText;
    }

    const before = requestText.slice(0, startOffset);
    const match = requestText.slice(startOffset, endOffset);
    const after = requestText.slice(endOffset);

    return (
      <>
        {before}
        <mark className="source-highlight" data-testid="source-highlight">
          {match}
        </mark>
        {after}
      </>
    );
  };

  return (
    <aside className="sticky-pane" aria-labelledby="source-viewer-heading">
      <div className="pane-header">
        <h2 id="source-viewer-heading" className="pane-title">
          Client request
        </h2>
        <button type="button" className="btn btn-outlined btn-sm" onClick={onEditRequest}>
          Edit request
        </button>
      </div>

      <div
        className="source-viewer"
        role="region"
        aria-label="Original request text with source highlight"
        onMouseUp={handleMouseUp}
      >
        {renderHighlightedText()}
      </div>

      <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <p className="meta-text">
          Select words above to link them as supporting evidence for an unclear or missing item.
        </p>
        <p className="meta-text">
          Evidence lock: {evidenceLock.passed ? 'verified' : 'sanitized'} (
          {evidenceLock.clientRequestConfirmed} from request, {evidenceLock.clientReplyConfirmed}{' '}
          from replies)
        </p>
        {activeSpan && (
          <p className="meta-text">
            Highlighted characters {activeSpan.startOffset}–{activeSpan.endOffset}
          </p>
        )}
      </div>
    </aside>
  );
};
