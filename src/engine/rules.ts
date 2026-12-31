import type { ConflictItem, Finding, FindingCategory, SourceSpan, TextSegment } from './types';

interface DeliverablePattern {
  label: string;
  category: FindingCategory;
  regex: RegExp;
  isComplex?: boolean;
}

const DELIVERABLE_PATTERNS: DeliverablePattern[] = [
  { label: 'Menu page', category: 'pages', regex: /\bmenu\s+page\b/i },
  { label: 'Contact form', category: 'features', regex: /\bcontact\s+form\b/i },
  { label: 'Landing page', category: 'pages', regex: /\blanding\s+page\b/i },
  { label: 'Home page', category: 'pages', regex: /\bhome\s*page\b/i },
  { label: 'About page', category: 'pages', regex: /\babout\s+(?:us\s+)?page\b/i },
  { label: 'Pricing page', category: 'pages', regex: /\bpricing\s+page\b/i },
  { label: 'Services page', category: 'pages', regex: /\bservices?\s+page\b/i },
  { label: 'Blog', category: 'pages', regex: /\bblog(?:\s+section|\s+page)?\b/i },
  { label: 'Portfolio / Gallery', category: 'pages', regex: /\b(?:portfolio|photo\s+gallery|gallery)\b/i },
  { label: 'Booking / Appointment system', category: 'features', regex: /\b(?:booking|appointment|reservation)\s*(?:system|page|form|feature)?\b/i, isComplex: true },
  { label: 'E-commerce / Online store', category: 'features', regex: /\b(?:e-?commerce|online\s+store|online\s+shop|shopping\s+cart|checkout|payment\s+integration)\b/i, isComplex: true },
  { label: 'User authentication / Accounts', category: 'features', regex: /\b(?:user\s+accounts?|login|sign\s*up|authentication|member\s+portal)\b/i, isComplex: true },
  { label: 'Admin dashboard', category: 'features', regex: /\b(?:admin\s+dashboard|dashboard|admin\s+panel|cms)\b/i, isComplex: true },
  { label: 'Search functionality', category: 'features', regex: /\bsearch\s+(?:bar|feature|functionality|page)\b/i },
  { label: 'Newsletter signup', category: 'features', regex: /\bnewsletter(?:\s+signup|\s+form)?\b/i },
  { label: 'API / Backend integration', category: 'features', regex: /\b(?:rest\s+api|api\s+integration|erp\s+integration|crm\s+integration|database)\b/i, isComplex: true },
  { label: 'Mobile application', category: 'features', regex: /\b(?:mobile\s+app|ios\s+app|android\s+app)\b/i, isComplex: true },
  { label: 'One-page site', category: 'pages', regex: /\b(?:one[- ]page|single[- ]page)\s+(?:site|website)\b/i },
  { label: 'Website / Web application', category: 'pages', regex: /\b(?:website|web\s*site|web\s+app(?:lication)?|site)\b/i },
];

const VAGUE_TERMS: Array<{ term: string; regex: RegExp; explanation: string }> = [
  { term: 'modern', regex: /\bmodern\b/i, explanation: 'Which examples show the look you mean?' },
  { term: 'simple', regex: /\bsimple\b/i, explanation: 'Unclear scope boundary — how many pages and features are expected?' },
  { term: 'clean', regex: /\bclean\b/i, explanation: 'Which reference sites show the visual style you want?' },
  { term: 'nice', regex: /\bnice\b/i, explanation: 'Subjective quality term — what concrete criteria define success?' },
  { term: 'quickly', regex: /\bquickly\b/i, explanation: 'By what date must it be live?' },
  { term: 'ASAP', regex: /\basap\b/i, explanation: 'By what exact calendar date must it be live?' },
  { term: 'as soon as possible', regex: /\bas\s+soon\s+as\s+possible\b/i, explanation: 'By what exact calendar date must it be live?' },
  { term: 'soon', regex: /\bsoon\b/i, explanation: 'By what specific date do you need this launched?' },
  { term: 'fast', regex: /\bfast\b/i, explanation: 'Does "fast" refer to delivery date or page load speed?' },
  { term: 'user-friendly', regex: /\buser[- ]friendly\b/i, explanation: 'Which usability or accessibility standards should we meet?' },
  { term: 'scalable', regex: /\bscalable\b/i, explanation: 'What traffic volume or growth targets should we design for?' },
  { term: 'affordable', regex: /\b(?:affordable|cheap|budget[- ]friendly)\b/i, explanation: 'What numeric budget range or ceiling are you working with?' },
  { term: 'a few / several', regex: /\b(?:a\s+few|several|some)\s+(?:pages|features|sections|updates)\b/i, explanation: 'Exact count and list of pages or features is unspecified.' },
  { term: 'etc.', regex: /\betc\.?\b/i, explanation: 'Open-ended list — what specific items are included?' },
];

const HEDGE_REGEX = /\b(?:maybe|might|probably|possibly|perhaps|not\s+sure(?:\s+if|\s+whether)?|we(?:'ll|\s+will)\s+see|if\s+possible|thinking\s+about|considering|could\s+also|hopefully)\b/i;

const NEGATION_PREFIX_REGEX = /\b(?:no|don't\s+need|do\s+not\s+need|don't\s+want|do\s+not\s+want|without|exclude|skip|not\s+looking\s+for|won't\s+need|will\s+not\s+need)\s+([^,.!?]+)/gi;

const CONCRETE_DEADLINE_REGEX = /\b(?:before|by|on|until|no\s+later\s+than)\s+(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*\d{4})?|\d{4}-\d{2}-\d{2}|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|end\s+of\s+(?:the\s+)?(?:week|month|quarter|year)|next\s+(?:week|month|Friday)|Q[1-4](?:\s+\d{4})?)\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b|\bin\s+\d+\s+(?:days?|weeks?|months?)\b/gi;

const RESPONSIBILITY_PATTERNS: Array<{ owner: 'Sender' | 'Developer/Team'; regex: RegExp }> = [
  { owner: 'Sender', regex: /\b(?:I(?:'ll|\s+will)|we(?:'ll|\s+will)|client\s+(?:will|can|to))\s+(?:send|provide|supply|share|write|upload|handle|manage)\s+([^,.!?]+)/i },
  { owner: 'Sender', regex: /\b(?:we\s+already\s+have)\s+([^,.!?]+)/i },
  { owner: 'Developer/Team', regex: /\b(?:you(?:'ll|\s+will)?\s+(?:need\s+to\s+)?(?:handle|manage|set\s+up|provide|write|design|build)|please\s+(?:handle|manage|set\s+up))\s+([^,.!?]+)/i },
];

const BUDGET_REGEX = /(?:\$|USD\s*|EUR\s*|£|INR\s*|Rs\.?\s*)\d[\d,]*(?:\s*[-–to]+\s*(?:\$|USD\s*|EUR\s*|£|INR\s*|Rs\.?\s*)?\d[\d,]*)?(?:\s*[kK])?|\bbudget\s+(?:is|of|around|under|max(?:imum)?)\s+[^,.!?]+/i;

const TECHNICAL_CONSTRAINT_REGEX = /\b(?:mobile[- ]responsive|responsive\s+design|wcag|accessibility|wordpress|shopify|webflow|react|next\.js|static\s+site|no\s+backend|seo[- ]ready)\b/i;

const MULTI_PAGE_COUNT_REGEX = /\b(\d+|five|six|seven|eight|nine|ten)\s+pages?\b/i;

function makeSpan(requestText: string, startOffset: number, endOffset: number): SourceSpan {
  return {
    startOffset,
    endOffset,
    quote: requestText.slice(startOffset, endOffset),
  };
}

function findSubSpan(requestText: string, segment: TextSegment, match: RegExpMatchArray): SourceSpan {
  const idx = match.index ?? 0;
  const start = segment.startOffset + idx;
  const end = start + match[0].length;
  return makeSpan(requestText, start, end);
}

export function extractFindingsFromSegments(
  requestText: string,
  segments: TextSegment[]
): Finding[] {
  const findings: Finding[] = [];
  let idCounter = 1;
  const nextId = () => `f-${idCounter++}`;

  const seenKeys = new Set<string>();
  const addUnique = (finding: Finding, dedupeKey: string): boolean => {
    if (seenKeys.has(dedupeKey)) return false;
    seenKeys.add(dedupeKey);
    findings.push(finding);
    return true;
  };

  for (const segment of segments) {
    const segText = segment.text;
    const isHedged = HEDGE_REGEX.test(segText);
    let matchedAnythingInSegment = false;

    // 1. Negations / Exclusions
    const negatedRanges: Array<{ start: number; end: number }> = [];
    NEGATION_PREFIX_REGEX.lastIndex = 0;
    let negMatch: RegExpExecArray | null;
    while ((negMatch = NEGATION_PREFIX_REGEX.exec(segText)) !== null) {
      const start = segment.startOffset + negMatch.index;
      const end = start + negMatch[0].length;
      negatedRanges.push({ start, end });

      const excludedThing = negMatch[1].trim();
      if (
        addUnique(
          {
            id: nextId(),
            title: `Exclude: ${excludedThing}`,
            detail: 'Explicitly excluded in the request.',
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'exclusion',
            origin: 'client_request',
            sourceSpan: makeSpan(requestText, start, end),
            reason: isHedged ? 'Exclusion is phrased with uncertainty.' : undefined,
          },
          `exclusion:${excludedThing.toLowerCase()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    const isInsideNegation = (absStart: number, absEnd: number) =>
      negatedRanges.some((r) => absStart >= r.start && absEnd <= r.end);

    // 2. Deliverables & Pages
    let matchedSpecificDeliverable = false;
    for (const pattern of DELIVERABLE_PATTERNS) {
      if (pattern.label === 'Website / Web application' && matchedSpecificDeliverable) {
        continue;
      }

      const match = pattern.regex.exec(segText);
      if (!match) continue;

      const absStart = segment.startOffset + match.index;
      const absEnd = absStart + match[0].length;
      if (isInsideNegation(absStart, absEnd)) continue;

      if (pattern.label !== 'Website / Web application') {
        matchedSpecificDeliverable = true;
      }

      const span = makeSpan(requestText, absStart, absEnd);
      if (isHedged) {
        if (
          addUnique(
            {
              id: nextId(),
              title: `Uncertain: ${pattern.label}`,
              detail: `Mentioned with hedging ("${segText}"). Needs confirmation before committing to scope.`,
              classification: 'unclear',
              category: pattern.category,
              origin: 'client_request',
              sourceSpan: makeSpan(requestText, segment.startOffset, segment.endOffset),
              reason: 'Statement contains hedging language (e.g., maybe, might, not sure).',
            },
            `deliverable-unclear:${pattern.label}`
          )
        ) {
          matchedAnythingInSegment = true;
        }
      } else {
        if (
          addUnique(
            {
              id: nextId(),
              title: pattern.label,
              detail: '',
              classification: 'confirmed',
              category: pattern.category,
              origin: 'client_request',
              sourceSpan: span,
            },
            `deliverable:${pattern.label}`
          )
        ) {
          matchedAnythingInSegment = true;
        }
      }
    }

    // 3. Explicit multi-page counts (e.g. "five pages")
    const countMatch = MULTI_PAGE_COUNT_REGEX.exec(segText);
    if (countMatch) {
      const span = findSubSpan(requestText, segment, countMatch);
      if (
        addUnique(
          {
            id: nextId(),
            title: `Page count: ${countMatch[0]}`,
            detail: `Request mentions "${countMatch[0]}".`,
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'pages',
            origin: 'client_request',
            sourceSpan: span,
          },
          `page-count:${countMatch[0].toLowerCase()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    // 4. Concrete Deadlines
    CONCRETE_DEADLINE_REGEX.lastIndex = 0;
    let deadlineMatch: RegExpExecArray | null;
    let segmentHasConcreteDeadline = false;
    while ((deadlineMatch = CONCRETE_DEADLINE_REGEX.exec(segText)) !== null) {
      segmentHasConcreteDeadline = true;
      const span = findSubSpan(requestText, segment, deadlineMatch);
      if (
        addUnique(
          {
            id: nextId(),
            title: `Launch ${deadlineMatch[0].trim()}`,
            detail: '',
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'deadline',
            origin: 'client_request',
            sourceSpan: span,
            reason: isHedged ? 'Timeline is hedged and needs firm confirmation.' : undefined,
          },
          `deadline:${deadlineMatch[0].toLowerCase().trim()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    // 5. Responsibilities
    for (const resp of RESPONSIBILITY_PATTERNS) {
      const rMatch = resp.regex.exec(segText);
      if (!rMatch) continue;
      const span = findSubSpan(requestText, segment, rMatch);
      const item = rMatch[1].trim();
      if (
        addUnique(
          {
            id: nextId(),
            title: `${resp.owner} supplies ${item}`,
            detail: '',
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'responsibilities',
            origin: 'client_request',
            sourceSpan: span,
            reason: isHedged ? 'Responsibility is phrased tentatively.' : undefined,
          },
          `resp:${resp.owner}:${item.toLowerCase()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    // 6. Budget
    const budgetMatch = BUDGET_REGEX.exec(segText);
    if (budgetMatch) {
      const span = findSubSpan(requestText, segment, budgetMatch);
      if (
        addUnique(
          {
            id: nextId(),
            title: `Budget: ${budgetMatch[0].trim()}`,
            detail: '',
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'budget',
            origin: 'client_request',
            sourceSpan: span,
          },
          `budget:${budgetMatch[0].toLowerCase().trim()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    // 7. Technical / Hosting Constraints
    const techMatch = TECHNICAL_CONSTRAINT_REGEX.exec(segText);
    if (
      techMatch &&
      !isInsideNegation(
        segment.startOffset + techMatch.index,
        segment.startOffset + techMatch.index + techMatch[0].length
      )
    ) {
      const span = findSubSpan(requestText, segment, techMatch);
      if (
        addUnique(
          {
            id: nextId(),
            title: `Constraint: ${techMatch[0].trim()}`,
            detail: '',
            classification: isHedged ? 'unclear' : 'confirmed',
            category: 'constraint',
            origin: 'client_request',
            sourceSpan: span,
          },
          `tech:${techMatch[0].toLowerCase().trim()}`
        )
      ) {
        matchedAnythingInSegment = true;
      }
    }

    // 8. Vague Language Detection -> Unclear findings
    const matchedVague = VAGUE_TERMS.filter((v) => v.regex.test(segText));
    const hasAsapPhrase = matchedVague.some((v) => v.term === 'as soon as possible');
    const filteredVague = hasAsapPhrase
      ? matchedVague.filter((v) => v.term !== 'soon')
      : matchedVague;
    if (filteredVague.length > 0) {
      for (const v of filteredVague) {
        const vMatch = v.regex.exec(segText);
        const vSpan = vMatch
          ? findSubSpan(requestText, segment, vMatch)
          : makeSpan(requestText, segment.startOffset, segment.endOffset);
        const category: FindingCategory =
          ['quickly', 'ASAP', 'as soon as possible', 'soon', 'fast'].includes(v.term) &&
          !segmentHasConcreteDeadline
            ? 'deadline'
            : v.term === 'affordable'
              ? 'budget'
              : v.term === 'modern' || v.term === 'clean'
                ? 'design'
                : 'pages';

        if (
          addUnique(
            {
              id: nextId(),
              title: `Unclear term: "${v.term}"`,
              detail: v.explanation,
              classification: 'unclear',
              category,
              origin: 'client_request',
              sourceSpan: vSpan,
              vagueTerms: [v.term],
              reason: v.explanation,
            },
            `vague:${segment.id}:${v.term}`
          )
        ) {
          matchedAnythingInSegment = true;
        }
      }
    }

    // 9. Nothing matched -> Not classified (nothing disappears silently!)
    if (!matchedAnythingInSegment) {
      addUnique(
        {
          id: nextId(),
          title: `Not classified: "${segText.length > 65 ? segText.slice(0, 62) + '...' : segText}"`,
          detail: 'This sentence did not match an automated rule. Review and label it if relevant.',
          classification: 'not_classified',
          category: 'general',
          origin: 'client_request',
          sourceSpan: makeSpan(requestText, segment.startOffset, segment.endOffset),
        },
        `unclassified:${segment.id}`
      );
    }
  }

  return findings;
}

export function detectConflicts(findings: Finding[]): {
  conflicts: ConflictItem[];
  conflictFindings: Finding[];
} {
  const conflicts: ConflictItem[] = [];
  const conflictFindings: Finding[] = [];
  let cId = 1;

  const pushConflict = (
    title: string,
    description: string,
    f1: Finding,
    f2: Finding,
    severity: 'high' | 'medium' = 'high'
  ) => {
    if (!f1.sourceSpan || !f2.sourceSpan) return;
    const id = `conflict-${cId++}`;
    conflicts.push({
      id,
      title,
      description,
      findingIds: [f1.id, f2.id],
      quotes: [f1.sourceSpan, f2.sourceSpan],
      severity,
    });
    conflictFindings.push({
      id: `cf-${id}`,
      title: `Conflict: ${title}`,
      detail: `${description} ("${f1.sourceSpan.quote}" vs "${f2.sourceSpan.quote}")`,
      classification: 'unclear',
      category: 'constraint',
      origin: 'client_request',
      sourceSpan: f1.sourceSpan,
      conflictQuotes: [f1.sourceSpan, f2.sourceSpan],
      reason: 'Contradictory statements require client clarification.',
    });
  };

  // 1. Two different deadlines
  const deadlines = findings.filter(
    (f) => f.category === 'deadline' && f.classification === 'confirmed' && f.sourceSpan
  );
  if (deadlines.length >= 2) {
    pushConflict(
      'Conflicting deadlines',
      'Request mentions two different target dates.',
      deadlines[0],
      deadlines[1]
    );
  }

  // 2. "One-page site" vs multiple pages
  const onePage = findings.find((f) => /one-page site/i.test(f.title) && f.sourceSpan);
  const multiPageCount = findings.find((f) => /page count:/i.test(f.title) && f.sourceSpan);
  const namedPages = findings.filter(
    (f) =>
      f.category === 'pages' &&
      f.classification === 'confirmed' &&
      !/one-page|website|page count/i.test(f.title) &&
      f.sourceSpan
  );
  if (onePage && (multiPageCount || namedPages.length >= 2)) {
    const other = multiPageCount ?? namedPages[0];
    pushConflict(
      'One-page vs. multi-page scope',
      'Request asks for a one-page site while also requesting multiple pages.',
      onePage,
      other
    );
  }

  // 3. "Simple" vs complex features
  const hasSimple = findings.find((f) => f.vagueTerms?.includes('simple') && f.sourceSpan);
  const complexFeatures = findings.filter(
    (f) =>
      f.classification !== 'missing' &&
      f.category === 'features' &&
      /e-commerce|booking|authentication|dashboard|api|mobile/i.test(f.title) &&
      f.sourceSpan
  );
  if (hasSimple && complexFeatures.length > 0) {
    pushConflict(
      'Scope vs. "simple" expectation',
      `Request describes the site as "simple" while requesting ${complexFeatures[0].title}.`,
      hasSimple,
      complexFeatures[0]
    );
  }

  // 4. Urgent vague timing vs complex features
  const urgentVague = findings.find(
    (f) => f.vagueTerms?.some((t) => ['quickly', 'ASAP', 'fast'].includes(t)) && f.sourceSpan
  );
  if (urgentVague && complexFeatures.length > 0) {
    pushConflict(
      'Urgent timeline vs. complex scope',
      `Request asks for urgent delivery alongside ${complexFeatures[0].title}.`,
      urgentVague,
      complexFeatures[0]
    );
  }

  // 5. Exclusion vs deliverable/feature/constraint
  const exclusions = findings.filter((f) => f.category === 'exclusion' && f.sourceSpan);
  const deliverables = findings.filter(
    (f) => (f.category === 'pages' || f.category === 'features' || f.category === 'constraint') && f.sourceSpan
  );
  for (const ex of exclusions) {
    const exLower = ex.title.toLowerCase();
    for (const del of deliverables) {
      const words = del.title.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      if (words.some((w) => exLower.includes(w))) {
        pushConflict(
          `Excluded vs. requested (${del.title})`,
          'One statement excludes this item while another requests it.',
          ex,
          del
        );
      }
    }
  }

  // 6. "No backend" vs auth/ecommerce/booking/api
  const noBackend = exclusions.find((e) => /backend|server|database/i.test(e.title) && e.sourceSpan);
  const needsBackend = deliverables.find(
    (d) => /authentication|dashboard|e-commerce|booking|api/i.test(d.title) && d.sourceSpan
  );
  if (noBackend && needsBackend) {
    pushConflict(
      'No backend vs. dynamic features',
      `Request excludes a backend while requiring ${needsBackend.title}.`,
      noBackend,
      needsBackend
    );
  }

  return { conflicts, conflictFindings };
}
