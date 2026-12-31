import type { ClarificationQuestion, ConflictItem, Finding, FindingCategory } from './types';

function getRankGroup(category: FindingCategory): ClarificationQuestion['rankGroup'] {
  if (
    category === 'pages' ||
    category === 'features' ||
    category === 'purpose' ||
    category === 'acceptance' ||
    category === 'constraint' ||
    category === 'exclusion'
  ) {
    return 'scope_acceptance';
  }
  if (category === 'deadline' || category === 'content' || category === 'responsibilities') {
    return 'deadline_content';
  }
  return 'preferences';
}

function groupOrder(group: ClarificationQuestion['rankGroup']): number {
  if (group === 'scope_acceptance') return 0;
  if (group === 'deadline_content') return 1;
  return 2;
}

function priorityOrder(p: 'high' | 'medium' | 'low'): number {
  return p === 'high' ? 0 : p === 'medium' ? 1 : 2;
}

function buildQuestionText(finding: Finding): {
  question: string;
  priority: 'high' | 'medium' | 'low';
  rationale: string;
} {
  if (finding.classification === 'unclear') {
    if (finding.vagueTerms && finding.vagueTerms.length > 0) {
      return {
        question: `You wrote "${finding.sourceSpan?.quote ?? finding.vagueTerms[0]}": ${finding.detail}`,
        priority: finding.category === 'pages' || finding.category === 'deadline' ? 'high' : 'medium',
        rationale: `Clarifies ambiguous term "${finding.vagueTerms.join(', ')}".`,
      };
    }
    return {
      question: `Regarding "${finding.sourceSpan?.quote ?? finding.title}", should we include this in the confirmed scope or leave it out?`,
      priority: 'high',
      rationale: finding.reason ?? 'Resolves uncertain or conflicting requirement.',
    };
  }

  switch (finding.category) {
    case 'pages':
      return {
        question: 'Besides any pages already mentioned, what other pages do you need (for example Home, About, or Pricing)?',
        priority: 'high',
        rationale: 'Defines full page scope before estimating.',
      };
    case 'features':
      return {
        question: /contact form/i.test(finding.title + finding.detail)
          ? 'Where should contact form messages be sent (email address or CRM)?'
          : 'Which interactive features must be included in the initial launch?',
        priority: 'high',
        rationale: finding.detail,
      };
    case 'purpose':
      return {
        question: 'What is the main goal or purpose of this project for your business?',
        priority: 'high',
        rationale: 'Ensures layout and copy support the core goal.',
      };
    case 'acceptance':
      return {
        question: 'What is your definition of done (devices to support, browser targets, and number of revision rounds)?',
        priority: 'high',
        rationale: 'Establishes clear acceptance criteria.',
      };
    case 'deadline':
      return {
        question: /year/i.test(finding.title)
          ? `Which year is intended for "${finding.detail.match(/"([^"]+)"/)?.[1] ?? 'the deadline'}"?`
          : 'What is the exact target launch date?',
        priority: 'high',
        rationale: 'Sets a verifiable calendar schedule.',
      };
    case 'content':
      return {
        question: 'Who will write and supply the final text/copy (such as page headings and menu text)?',
        priority: 'high',
        rationale: 'Prevents content delays.',
      };
    case 'responsibilities':
      return {
        question: 'Who will handle remaining assets, updates, and ongoing maintenance after launch?',
        priority: 'medium',
        rationale: 'Clarifies ownership boundaries.',
      };
    case 'design':
      return {
        question: 'Do you have a logo, brand colours, or 1–2 example sites whose look you want to match?',
        priority: 'low',
        rationale: 'Aligns visual direction.',
      };
    case 'audience':
      return {
        question: 'Who is the primary target audience for this project?',
        priority: 'low',
        rationale: 'Guides tone and UX decisions.',
      };
    case 'budget':
      return {
        question: 'Do you have a target budget range or ceiling for this project?',
        priority: 'medium',
        rationale: 'Aligns solution complexity with budget.',
      };
    case 'hosting':
      return {
        question: 'Do you already have a domain name and hosting provider, or should we include setup?',
        priority: 'low',
        rationale: 'Clarifies deployment ownership.',
      };
    default:
      return {
        question: `Could you clarify "${finding.title.replace(/^Missing:\s*/i, '')}"?`,
        priority: 'medium',
        rationale: finding.detail,
      };
  }
}

export function generateQuestions(
  findings: Finding[],
  conflicts: ConflictItem[],
  previousQuestions: ClarificationQuestion[] = []
): ClarificationQuestion[] {
  const prevByFinding = new Map(previousQuestions.map((q) => [q.linkedFindingId, q]));
  const questions: ClarificationQuestion[] = [];
  const seenPrompts = new Set<string>();
  let qId = 1;

  // Preserve answered questions first
  const addedIds = new Set<string>();
  for (const prev of previousQuestions) {
    if (prev.answered) {
      questions.push({ ...prev, id: `q-${qId++}` });
      addedIds.add(prev.linkedFindingId);
    }
  }

  for (const conflict of conflicts) {
    if (addedIds.has(conflict.id)) continue;
    const prompt = `We found a potential conflict ("${conflict.quotes[0].quote}" vs "${conflict.quotes[1].quote}"): ${conflict.description} Which should we follow?`;
    const key = prompt.toLowerCase();
    if (seenPrompts.has(key)) continue;
    seenPrompts.add(key);

    const prev = prevByFinding.get(conflict.id);
    questions.push({
      id: `q-${qId++}`,
      question: prev?.question ?? prompt,
      priority: 'high',
      rankGroup: 'scope_acceptance',
      category: 'constraint',
      linkedFindingId: conflict.id,
      rationale: conflict.title,
      answered: prev?.answered ?? false,
      answerText: prev?.answerText,
    });
    addedIds.add(conflict.id);
  }

  for (const finding of findings) {
    if (finding.classification === 'confirmed' || finding.classification === 'not_classified') {
      continue;
    }
    if (addedIds.has(finding.id)) continue;
    // Skip duplicate conflict-finding if conflict item already generated a question
    if (finding.id.startsWith('cf-')) continue;

    const built = buildQuestionText(finding);
    const key = built.question.toLowerCase();
    if (seenPrompts.has(key)) continue;
    seenPrompts.add(key);

    const prev = prevByFinding.get(finding.id);
    questions.push({
      id: `q-${qId++}`,
      question: prev?.question ?? built.question,
      priority: built.priority,
      rankGroup: getRankGroup(finding.category),
      category: finding.category,
      linkedFindingId: finding.id,
      rationale: built.rationale,
      answered: prev?.answered ?? false,
      answerText: prev?.answerText,
    });
    addedIds.add(finding.id);
  }

  return questions.sort((a, b) => {
    const gDiff = groupOrder(a.rankGroup) - groupOrder(b.rankGroup);
    if (gDiff !== 0) return gDiff;
    return priorityOrder(a.priority) - priorityOrder(b.priority);
  });
}
