import React from 'react';
import { FileText } from 'lucide-react';
import type { SourceSpan } from '../engine/types';

interface SourceViewerProps {
  requestText: string;
  activeSpan: SourceSpan | null;
  onTextSelection?: (selection: { startOffset: number; endOffset: number; quote: string } | null) => void;
}

export const SourceViewer: React.FC<SourceViewerProps> = ({
  requestText,
  activeSpan,
  onTextSelection,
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
    <section className="card" aria-labelledby="source-viewer-heading">
      <div className="card-header">
        <h2 id="source-viewer-heading" className="card-title">
          <FileText size={18} aria-hidden="true" />
          Original Client Request (Evidence Source)
        </h2>
        {activeSpan && (
          <span className="badge badge-confirmed">
            Tracing [{activeSpan.startOffset}:{activeSpan.endOffset}]
          </span>
        )}
      </div>
      <div
        className="source-viewer"
        role="region"
        aria-label="Original request text with source highlight"
        onMouseUp={handleMouseUp}
      >
        {renderHighlightedText()}
      </div>
      <p className="finding-detail" style={{ marginTop: '0.5rem', fontSize: '0.76rem' }}>
        Tip: Select any words above to link them as supporting evidence for an item.
      </p>
    </section>
  );
};
