import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../analyze';
import { isValidSpanInText } from '../evidenceLock';
import { TEST_FIXTURES } from './fixtures';

describe('BriefReady 22-Fixture Evaluation & Accuracy Metrics', () => {
  it('enforces 100% Evidence Lock and achieves >= 80% explicit item recall across 22 fixtures', () => {
    let totalConfirmed = 0;
    let validConfirmed = 0;
    let totalExpectedExplicit = 0;
    let matchedExpectedExplicit = 0;

    for (const fx of TEST_FIXTURES) {
      const res = analyzeRequest(fx.requestText);

      if (fx.expectedRejectionOrWarning) {
        expect(res.validation.isEmpty || res.validation.tooShort).toBe(true);
      }

      // Check 100% Evidence Lock on all confirmed findings
      const confirmed = res.findings.filter((f) => f.classification === 'confirmed');
      for (const f of confirmed) {
        totalConfirmed++;
        if (f.origin === 'client_request' && isValidSpanInText(fx.requestText, f.sourceSpan)) {
          validConfirmed++;
        }
      }

      // Check explicit item recall against hand-written expectations
      const searchableText = res.findings
        .filter((f) => f.classification !== 'missing')
        .map((f) => `${f.title} ${f.detail} ${f.sourceSpan?.quote ?? ''}`)
        .join(' | ');

      for (const pat of fx.expectedExplicitPatterns) {
        totalExpectedExplicit++;
        if (pat.test(searchableText)) {
          matchedExpectedExplicit++;
        }
      }

      // Check expected vague terms
      if (fx.expectedUnclearTerms) {
        const unclearTermsFound = res.findings
          .filter((f) => f.classification === 'unclear')
          .flatMap((f) => f.vagueTerms ?? []);
        for (const term of fx.expectedUnclearTerms) {
          expect(unclearTermsFound).toContain(term);
        }
      }

      // Check expected conflict
      if (fx.expectedConflict) {
        expect(res.conflicts.length).toBeGreaterThan(0);
      }
    }

    const evidenceLockRate = totalConfirmed === 0 ? 1 : validConfirmed / totalConfirmed;
    const explicitRecallRate =
      totalExpectedExplicit === 0 ? 1 : matchedExpectedExplicit / totalExpectedExplicit;

    console.info(
      `[Metrics] Confirmed with valid source: ${validConfirmed}/${totalConfirmed} (${(evidenceLockRate * 100).toFixed(1)}%)`
    );
    console.info(
      `[Metrics] Explicit item recall: ${matchedExpectedExplicit}/${totalExpectedExplicit} (${(explicitRecallRate * 100).toFixed(1)}%)`
    );

    expect(evidenceLockRate).toBe(1);
    expect(explicitRecallRate).toBeGreaterThanOrEqual(0.8);
  });
});
