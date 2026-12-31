import type { Classification, EvidenceLockReport, Finding, SourceSpan } from './types';

/**
 * Verifies that a SourceSpan exists word-for-word at [startOffset, endOffset] in `text`.
 */
export function isValidSpanInText(text: string, span: SourceSpan | null | undefined): boolean {
  if (!span) return false;
  const { startOffset, endOffset, quote } = span;
  if (
    !Number.isInteger(startOffset) ||
    !Number.isInteger(endOffset) ||
    startOffset < 0 ||
    endOffset <= startOffset ||
    endOffset > text.length
  ) {
    return false;
  }
  if (quote.trim().length === 0) return false;
  return text.slice(startOffset, endOffset) === quote;
}

/**
 * Checks whether an edited finding title still shares meaningful terms with its
 * supporting quote. Used when a user edits a confirmed item's wording.
 */
export function isWordingSupportedByQuote(title: string, quote: string): boolean {
  const stopWords = new Set([
    'a', 'an', 'the', 'to', 'be', 'is', 'are', 'for', 'of', 'and', 'or', 'in', 'on',
    'with', 'by', 'will', 'client', 'sender', 'target', 'timeline', 'launch', 'page',
    'exclude', 'responsibility', 'supplies', 'website', 'site', 'built',
  ]);
  const titleWords = title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  if (titleWords.length === 0) {
    return true;
  }

  const quoteLower = quote.toLowerCase();
  const matched = titleWords.filter((w) => quoteLower.includes(w));
  return matched.length / titleWords.length >= 0.5;
}

/**
 * Single authoritative Evidence Lock enforcer used across:
 * - initial analysis
 * - manual editing & relabelling
 * - client-answer resolution
 * - loading a saved brief from SQLite
 */
export function enforceEvidenceLock(
  requestText: string,
  findings: Finding[]
): { sanitizedFindings: Finding[]; report: EvidenceLockReport } {
  const violations: string[] = [];
  let totalConfirmed = 0;
  let clientRequestConfirmed = 0;
  let clientReplyConfirmed = 0;
  let addedByYouCount = 0;

  const sanitizedFindings = findings.map((f) => {
    if (f.origin === 'added_by_you' || f.origin === 'not_in_request') {
      if (f.origin === 'added_by_you') {
        addedByYouCount++;
      }
      if (f.classification === 'confirmed') {
        violations.push(
          `Finding "${f.title}" (${f.id}) is "${f.origin === 'not_in_request' ? 'Not in request' : 'Added by you'}" without a client quote or client reply; downgraded to unclear.`
        );
        return {
          ...f,
          classification: f.origin === 'not_in_request' ? ('missing' as const) : ('unclear' as const),
          reason:
            'Evidence Lock: items not backed by client words cannot be marked Confirmed.',
        };
      }
      return f;
    }

    if (f.classification !== 'confirmed') {
      if (f.classification === 'unclear' && f.origin === 'client_request' && f.sourceSpan) {
        if (!isValidSpanInText(requestText, f.sourceSpan)) {
          return { ...f, sourceSpan: null };
        }
      }
      return f;
    }

    if (f.origin === 'client_request') {
      if (!isValidSpanInText(requestText, f.sourceSpan)) {
        violations.push(
          `Finding "${f.title}" (${f.id}) lacked a valid word-for-word source span in the request; downgraded to unclear.`
        );
        return {
          ...f,
          classification: 'unclear' as const,
          reason: 'Evidence Lock: missing or mismatched source phrase in original request.',
        };
      }
      totalConfirmed++;
      clientRequestConfirmed++;
      return f;
    }

    const replyValid =
      typeof f.replyText === 'string' && isValidSpanInText(f.replyText, f.replySpan);
    if (!replyValid) {
      violations.push(
        `Finding "${f.title}" (${f.id}) lacked a valid recorded client reply span; downgraded to unclear.`
      );
      return {
        ...f,
        classification: 'unclear' as const,
        reason: 'Evidence Lock: missing or mismatched client reply span.',
      };
    }

    totalConfirmed++;
    clientReplyConfirmed++;
    return f;
  });

  return {
    sanitizedFindings,
    report: {
      passed: violations.length === 0,
      totalConfirmed,
      clientRequestConfirmed,
      clientReplyConfirmed,
      addedByYouCount,
      violations,
    },
  };
}

export function editFindingThroughLock(
  finding: Finding,
  nextTitle: string,
  nextDetail: string
): Finding {
  if (finding.classification === 'confirmed') {
    const supportingQuote =
      finding.origin === 'client_reply'
        ? finding.replySpan?.quote ?? ''
        : finding.sourceSpan?.quote ?? '';

    if (!isWordingSupportedByQuote(nextTitle, supportingQuote)) {
      return {
        ...finding,
        title: nextTitle,
        detail: nextDetail,
        origin: 'added_by_you',
        classification: 'unclear',
        reason:
          'Edited wording is no longer directly supported by the original client quote; marked "Added by you" and Unclear.',
      };
    }
  }

  return {
    ...finding,
    title: nextTitle,
    detail: nextDetail,
  };
}

export function confirmWithRequestSelection(
  finding: Finding,
  requestText: string,
  startOffset: number,
  endOffset: number
): Finding {
  const quote = requestText.slice(startOffset, endOffset);
  const span: SourceSpan = { startOffset, endOffset, quote };
  if (!isValidSpanInText(requestText, span)) {
    return finding;
  }
  return {
    ...finding,
    classification: 'confirmed',
    origin: 'client_request',
    sourceSpan: span,
    reason: undefined,
  };
}

export function confirmWithClientReply(finding: Finding, replyText: string): Finding {
  const trimmed = replyText.trim();
  const startOffset = replyText.indexOf(trimmed);
  const endOffset = startOffset + trimmed.length;

  return {
    ...finding,
    title: finding.title.replace(/^Missing:\s*/i, ''),
    detail: trimmed,
    classification: 'confirmed',
    origin: 'client_reply',
    replyText,
    replySpan: {
      startOffset,
      endOffset,
      quote: trimmed,
    },
    reason: undefined,
  };
}

export function relabelFindingThroughLock(
  finding: Finding,
  nextClassification: Classification,
  requestText: string
): Finding {
  if (nextClassification === 'confirmed') {
    const hasRequestEvidence =
      finding.origin === 'client_request' && isValidSpanInText(requestText, finding.sourceSpan);
    const hasReplyEvidence =
      finding.origin === 'client_reply' &&
      typeof finding.replyText === 'string' &&
      isValidSpanInText(finding.replyText, finding.replySpan);

    if (!hasRequestEvidence && !hasReplyEvidence) {
      return {
        ...finding,
        classification: 'unclear',
        reason:
          'Select supporting words in the request or record a client reply to mark this Confirmed.',
      };
    }
  }

  return {
    ...finding,
    classification: nextClassification,
  };
}
