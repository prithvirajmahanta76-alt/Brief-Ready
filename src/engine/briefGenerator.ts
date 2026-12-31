import type { BriefSection, ChecklistItem, Finding } from './types';

function originLabel(origin: Finding['origin']): string {
  if (origin === 'client_request') return 'Client request';
  if (origin === 'client_reply') return 'Client reply';
  if (origin === 'not_in_request') return 'Not in request';
  return 'Added by you';
}

function formatConfirmedBullet(f: Finding): string {
  const quote =
    f.origin === 'client_reply'
      ? f.replySpan?.quote
      : f.sourceSpan?.quote;
  const sourceNote = quote ? ` — ${originLabel(f.origin)}: "${quote}"` : ` — ${originLabel(f.origin)}`;
  return `- ${f.title}${sourceNote}`;
}

function formatUnresolvedBullet(f: Finding): string {
  if (f.classification === 'missing') {
    return `- [To be confirmed] ${f.title.replace(/^Missing:\s*/i, '')} (${f.detail})`;
  }
  const quote = f.sourceSpan ? ` ("${f.sourceSpan.quote}")` : '';
  return `- [Unclear] ${f.title}${quote}: ${f.detail}`;
}

export function generateBriefSections(findings: Finding[]): BriefSection[] {
  const confirmed = findings.filter((f) => f.classification === 'confirmed');
  const scopeItems = confirmed.filter(
    (f) => f.category === 'pages' || f.category === 'features' || f.category === 'purpose' || f.category === 'audience'
  );
  const exclusions = confirmed.filter((f) => f.category === 'exclusion');
  const deadlines = confirmed.filter((f) => f.category === 'deadline');
  const responsibilities = confirmed.filter(
    (f) => f.category === 'responsibilities' || f.category === 'content'
  );
  const constraints = confirmed.filter(
    (f) =>
      f.category === 'constraint' ||
      f.category === 'budget' ||
      f.category === 'hosting' ||
      f.category === 'design' ||
      f.category === 'acceptance'
  );
  const unresolved = findings.filter(
    (f) => f.classification === 'unclear' || f.classification === 'missing'
  );

  return [
    {
      id: 'sec-overview',
      key: 'overview',
      title: '1. Confirmed Scope & Deliverables',
      content:
        scopeItems.length > 0
          ? scopeItems.map(formatConfirmedBullet).join('\n')
          : 'To be confirmed — no specific pages or features confirmed yet.',
      sourceFindingIds: scopeItems.map((f) => f.id),
    },
    {
      id: 'sec-exclusions',
      key: 'exclusions',
      title: '2. Explicit Exclusions (Out of Scope)',
      content:
        exclusions.length > 0
          ? exclusions.map(formatConfirmedBullet).join('\n')
          : 'None stated in the request.',
      sourceFindingIds: exclusions.map((f) => f.id),
    },
    {
      id: 'sec-timeline',
      key: 'timeline',
      title: '3. Timeline & Deadlines',
      content:
        deadlines.length > 0
          ? deadlines.map(formatConfirmedBullet).join('\n')
          : 'To be confirmed — no concrete deadline stated.',
      sourceFindingIds: deadlines.map((f) => f.id),
    },
    {
      id: 'sec-responsibilities',
      key: 'responsibilities',
      title: '4. Responsibilities & Content Ownership',
      content:
        responsibilities.length > 0
          ? responsibilities.map(formatConfirmedBullet).join('\n')
          : 'To be confirmed — content and asset ownership not yet assigned.',
      sourceFindingIds: responsibilities.map((f) => f.id),
    },
    {
      id: 'sec-constraints',
      key: 'constraints',
      title: '5. Constraints, Budget & Acceptance',
      content:
        constraints.length > 0
          ? constraints.map(formatConfirmedBullet).join('\n')
          : 'To be confirmed — no technical, budget, or acceptance criteria confirmed.',
      sourceFindingIds: constraints.map((f) => f.id),
    },
    {
      id: 'sec-unresolved',
      key: 'unresolved',
      title: '6. To Be Confirmed (Unclear & Missing)',
      content:
        unresolved.length > 0
          ? unresolved.map(formatUnresolvedBullet).join('\n')
          : 'All tracked decisions are confirmed.',
      sourceFindingIds: unresolved.map((f) => f.id),
    },
  ];
}

export function generateChecklist(findings: Finding[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let idx = 1;

  for (const f of findings) {
    if (f.classification === 'not_classified') continue;
    if (f.classification === 'confirmed') {
      items.push({
        id: `chk-${idx++}`,
        text: `${f.category === 'exclusion' ? 'Verify excluded' : 'Deliver / verify'}: ${f.title}`,
        completed: false,
        origin: f.origin,
        linkedFindingId: f.id,
      });
    } else {
      items.push({
        id: `chk-${idx++}`,
        text: `To be confirmed: ${f.title.replace(/^Missing:\s*/i, '')}`,
        completed: false,
        origin: f.origin,
        linkedFindingId: f.id,
      });
    }
  }

  return items;
}
