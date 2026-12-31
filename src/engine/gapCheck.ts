import type { Finding, FindingCategory } from './types';

interface DecisionCheck {
  key: string;
  category: FindingCategory;
  title: string;
  detail: string;
  isCovered: (findings: Finding[]) => boolean;
}

const REQUIRED_DECISIONS: DecisionCheck[] = [
  {
    key: 'purpose',
    category: 'purpose',
    title: 'Missing: Project purpose and primary goal',
    detail: 'What business or user outcome this project should achieve is not stated.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          (f.category === 'purpose' ||
            /bakery|business|portfolio|store|restaurant|saas|clinic|agency/i.test(
              f.sourceSpan?.quote ?? f.title
            ))
      ),
  },
  {
    key: 'audience',
    category: 'audience',
    title: 'Missing: Target audience',
    detail: 'Who will use the product or visit the site is not specified.',
    isCovered: (findings) =>
      findings.some((f) => f.classification === 'confirmed' && f.category === 'audience'),
  },
  {
    key: 'pages',
    category: 'pages',
    title: 'Missing: Complete page list / other pages',
    detail: 'Full list of pages (e.g., Home, About, Menu, Contact) is not settled.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          f.category === 'pages' &&
          !/^Website \/ Web application$/i.test(f.title) &&
          findings.filter((x) => x.classification === 'confirmed' && x.category === 'pages').length >= 3
      ),
  },
  {
    key: 'features',
    category: 'features',
    title: 'Missing: Core features and form/data handling',
    detail: 'Specific interactive features or where form/booking submissions should go are not defined.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          f.category === 'features' &&
          !/contact form/i.test(f.title)
      ),
  },
  {
    key: 'content',
    category: 'content',
    title: 'Missing: Written copy and content text',
    detail: 'Who will write and supply the page text (e.g., menu text, headings, descriptions) is not confirmed.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          (f.category === 'content' ||
            (f.category === 'responsibilities' && /copy|text|content|menu text|writing/i.test(f.title + ' ' + f.detail)))
      ),
  },
  {
    key: 'design',
    category: 'design',
    title: 'Missing: Design direction and branding',
    detail: 'No brand colours, logo, typography, or reference sites have been provided.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          (f.category === 'design' ||
            (f.category === 'responsibilities' && /brand|logo|design|figma/i.test(f.title)))
      ),
  },
  {
    key: 'deadline',
    category: 'deadline',
    title: 'Missing: Concrete launch date',
    detail: 'No specific calendar launch date or milestone schedule was confirmed.',
    isCovered: (findings) =>
      findings.some((f) => f.classification === 'confirmed' && f.category === 'deadline'),
  },
  {
    key: 'budget',
    category: 'budget',
    title: 'Missing: Budget range or commercial terms',
    detail: 'No budget ceiling, payment schedule, or pricing expectations were stated.',
    isCovered: (findings) =>
      findings.some((f) => f.classification === 'confirmed' && f.category === 'budget'),
  },
  {
    key: 'hosting',
    category: 'hosting',
    title: 'Missing: Hosting, domain, and deployment ownership',
    detail: 'Where the site will be hosted and who owns/manages the domain is not specified.',
    isCovered: (findings) =>
      findings.some(
        (f) =>
          f.classification === 'confirmed' &&
          (f.category === 'hosting' ||
            (f.category === 'responsibilities' && /host|domain|deploy|server/i.test(f.title)))
      ),
  },
  {
    key: 'responsibilities',
    category: 'responsibilities',
    title: 'Missing: Remaining asset and maintenance responsibilities',
    detail: 'Ongoing maintenance and unmentioned asset ownership are not yet assigned.',
    isCovered: (findings) =>
      findings.some((f) => f.classification === 'confirmed' && f.category === 'responsibilities'),
  },
  {
    key: 'acceptance',
    category: 'acceptance',
    title: 'Missing: Definition of done and acceptance criteria',
    detail: 'No acceptance criteria, device/browser targets, or revision limits were stated.',
    isCovered: (findings) =>
      findings.some((f) => f.classification === 'confirmed' && f.category === 'acceptance'),
  },
];

export function detectMissingGaps(existingFindings: Finding[]): Finding[] {
  const missing: Finding[] = [];
  let gapIndex = 1;

  for (const dim of REQUIRED_DECISIONS) {
    if (!dim.isCovered(existingFindings)) {
      missing.push({
        id: `gap-${gapIndex++}`,
        title: dim.title,
        detail: dim.detail,
        classification: 'missing',
        category: dim.category,
        origin: 'added_by_you',
        sourceSpan: null,
        reason: 'Important project decision not addressed in the request.',
      });
    }
  }

  const confirmedDeadlines = existingFindings.filter(
    (f) => f.classification === 'confirmed' && f.category === 'deadline'
  );
  if (
    confirmedDeadlines.length > 0 &&
    confirmedDeadlines.every((d) => !/\b20\d{2}\b/.test(d.sourceSpan?.quote ?? d.title))
  ) {
    missing.push({
      id: `gap-${gapIndex++}`,
      title: 'Missing: Deadline year',
      detail: `Target date "${confirmedDeadlines[0].sourceSpan?.quote ?? confirmedDeadlines[0].title}" does not specify the year.`,
      classification: 'missing',
      category: 'deadline',
      origin: 'added_by_you',
      sourceSpan: null,
      reason: 'Calendar date without a year can cause scheduling ambiguity.',
    });
  }

  const hasContactForm = existingFindings.some(
    (f) => f.classification === 'confirmed' && /contact\s+form/i.test(f.title)
  );
  const hasFormDestination = existingFindings.some(
    (f) =>
      f.classification === 'confirmed' &&
      /email\s+to|messages?\s+go|send\s+to\s+\S+@|inbox|crm/i.test(f.sourceSpan?.quote ?? f.detail)
  );
  if (hasContactForm && !hasFormDestination) {
    missing.push({
      id: `gap-${gapIndex}`,
      title: 'Missing: Where contact form messages go',
      detail: 'Contact form is requested, but the recipient email address or inbox is not specified.',
      classification: 'missing',
      category: 'features',
      origin: 'added_by_you',
      sourceSpan: null,
      reason: 'Contact forms require a confirmed delivery destination.',
    });
  }

  return missing;
}
