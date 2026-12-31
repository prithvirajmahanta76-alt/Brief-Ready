import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../analyze';
import {
  confirmWithRequestSelection,
  editFindingThroughLock,
  enforceEvidenceLock,
  relabelFindingThroughLock,
} from '../evidenceLock';
import type { Finding } from '../types';

describe('BriefReady Analysis Engine & Evidence Lock', () => {
  it('handles empty and whitespace-only input safely', () => {
    const empty = analyzeRequest('   \n  ');
    expect(empty.validation.isValid).toBe(false);
    expect(empty.validation.isEmpty).toBe(true);
    expect(empty.findings).toHaveLength(0);
    expect(empty.questions).toHaveLength(0);
  });

  it('analyses Acceptance Example A ("Build a modern website quickly.") without inventing scope', () => {
    const res = analyzeRequest('Build a modern website quickly.');
    expect(res.validation.isValid).toBe(true);
    expect(res.evidenceLock.passed).toBe(true);

    const confirmed = res.findings.filter((f) => f.classification === 'confirmed');
    const unclear = res.findings.filter((f) => f.classification === 'unclear');
    const missing = res.findings.filter((f) => f.classification === 'missing');

    expect(confirmed.some((f) => /website/i.test(f.title))).toBe(true);
    expect(unclear.some((f) => f.vagueTerms?.includes('modern'))).toBe(true);
    expect(unclear.some((f) => f.vagueTerms?.includes('quickly'))).toBe(true);
    expect(missing.length).toBeGreaterThanOrEqual(5);
  });

  it('analyses Acceptance Example B (Bakery) with confirmed items, unclear "simple", and missing year/destination', () => {
    const text =
      "We need a simple site for our bakery with a menu page and contact form. I'll send photos. Launch before 10 March.";
    const res = analyzeRequest(text);

    const confirmed = res.findings.filter((f) => f.classification === 'confirmed');
    const titles = confirmed.map((f) => f.title);
    expect(titles).toContain('Menu page');
    expect(titles).toContain('Contact form');
    expect(titles.some((t) => /before 10 March/i.test(t))).toBe(true);
    expect(titles.some((t) => /Sender supplies photos/i.test(t))).toBe(true);

    for (const f of confirmed) {
      expect(f.origin).toBe('client_request');
      expect(f.sourceSpan).not.toBeNull();
      expect(text.slice(f.sourceSpan!.startOffset, f.sourceSpan!.endOffset)).toBe(
        f.sourceSpan!.quote
      );
    }

    expect(
      res.findings.some((f) => f.classification === 'unclear' && f.vagueTerms?.includes('simple'))
    ).toBe(true);

    const missingTitles = res.findings
      .filter((f) => f.classification === 'missing')
      .map((f) => f.title);
    expect(missingTitles.some((t) => /Deadline year/i.test(t))).toBe(true);
    expect(missingTitles.some((t) => /Where contact form messages go/i.test(t))).toBe(true);
    expect(res.findings.filter((f) => f.classification === 'missing').every((f) => f.origin === 'not_in_request')).toBe(true);
  });

  it('quotes the whole phrase "as soon as possible" rather than only "soon"', () => {
    const res = analyzeRequest('Build a landing page as soon as possible.');
    const asapFinding = res.findings.find(
      (f) => f.classification === 'unclear' && f.vagueTerms?.includes('as soon as possible')
    );
    expect(asapFinding).toBeDefined();
    expect(asapFinding?.sourceSpan?.quote).toBe('as soon as possible');
    expect(res.findings.some((f) => f.vagueTerms?.includes('soon'))).toBe(false);
  });

  it('flags non-project text while accepting short or informal real requests', () => {
    const nonProject = analyzeRequest('I want to eat a ice cream.');
    expect(nonProject.validation.looksLikeProjectRequest).toBe(false);

    for (const realShort of [
      'need site for shop',
      'redo my website',
      'pls make app for salon',
      'fix contact form on my site',
    ]) {
      const res = analyzeRequest(realShort);
      expect(res.validation.isValid).toBe(true);
      expect(res.validation.looksLikeProjectRequest).toBe(true);
    }
  });

  it('emits Not classified for unmatched sentences so nothing disappears silently', () => {
    const res = analyzeRequest('My cousin recommended you. Build a contact form.');
    const notClassified = res.findings.filter((f) => f.classification === 'not_classified');
    expect(notClassified.length).toBe(1);
    expect(notClassified[0].sourceSpan?.quote).toBe('My cousin recommended you.');
  });

  it('enforces Evidence Lock on added_by_you, invalid spans, relabelling, and unsupported edits', () => {
    const requestText = 'Build a contact form.';
    const badFindings: Finding[] = [
      {
        id: 'bad-1',
        title: 'Invented deliverable',
        detail: 'Not in text',
        classification: 'confirmed',
        category: 'features',
        origin: 'client_request',
        sourceSpan: null,
      },
      {
        id: 'bad-2',
        title: 'Typed by user',
        detail: 'Manual note',
        classification: 'confirmed',
        category: 'budget',
        origin: 'added_by_you',
        sourceSpan: null,
      },
    ];

    const { sanitizedFindings, report } = enforceEvidenceLock(requestText, badFindings);
    expect(report.passed).toBe(false);
    expect(report.violations).toHaveLength(2);
    expect(sanitizedFindings[0].classification).toBe('unclear');
    expect(sanitizedFindings[1].classification).toBe('unclear');

    // Cannot relabel added_by_you to confirmed without selection
    const relabeled = relabelFindingThroughLock(sanitizedFindings[1], 'confirmed', requestText);
    expect(relabeled.classification).toBe('unclear');

    // Can confirm using explicit request selection
    const promoted = confirmWithRequestSelection(sanitizedFindings[1], requestText, 8, 20);
    expect(promoted.classification).toBe('confirmed');
    expect(promoted.origin).toBe('client_request');
    expect(promoted.sourceSpan?.quote).toBe('contact form');

    // Editing wording of a confirmed item so quote no longer supports it marks it added_by_you + unclear
    const edited = editFindingThroughLock(promoted, 'Full ERP integration', 'Changed scope');
    expect(edited.origin).toBe('added_by_you');
    expect(edited.classification).toBe('unclear');
  });
});
