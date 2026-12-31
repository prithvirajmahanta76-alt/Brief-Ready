export type Classification = 'confirmed' | 'unclear' | 'missing' | 'not_classified';

export type FindingCategory =
  | 'purpose'
  | 'audience'
  | 'pages'
  | 'features'
  | 'content'
  | 'design'
  | 'deadline'
  | 'budget'
  | 'hosting'
  | 'responsibilities'
  | 'acceptance'
  | 'exclusion'
  | 'constraint'
  | 'general';

export type FindingOrigin = 'client_request' | 'client_reply' | 'added_by_you' | 'not_in_request';

export const MAX_REQUEST_LENGTH = 20000;

export interface SourceSpan {
  startOffset: number;
  endOffset: number;
  quote: string;
}

export interface Finding {
  id: string;
  title: string;
  detail: string;
  classification: Classification;
  category: FindingCategory;
  origin: FindingOrigin;
  sourceSpan: SourceSpan | null;
  replyText?: string;
  replySpan?: SourceSpan | null;
  vagueTerms?: string[];
  reason?: string;
  conflictQuotes?: [SourceSpan, SourceSpan];
}

export interface TextSegment {
  id: string;
  text: string;
  startOffset: number;
  endOffset: number;
}

export interface ConflictItem {
  id: string;
  title: string;
  description: string;
  findingIds: string[];
  quotes: [SourceSpan, SourceSpan];
  severity: 'high' | 'medium';
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: 'high' | 'medium' | 'low';
  rankGroup: 'scope_acceptance' | 'deadline_content' | 'preferences';
  category: FindingCategory;
  linkedFindingId: string;
  rationale: string;
  answered: boolean;
  answerText?: string;
}

export interface BriefSection {
  id: string;
  key: string;
  title: string;
  content: string;
  sourceFindingIds: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  origin: FindingOrigin;
  linkedFindingId?: string;
}

export interface EvidenceLockReport {
  passed: boolean;
  totalConfirmed: number;
  clientRequestConfirmed: number;
  clientReplyConfirmed: number;
  addedByYouCount: number;
  violations: string[];
}

export interface InputValidation {
  isValid: boolean;
  isEmpty: boolean;
  tooShort: boolean;
  tooLong: boolean;
  looksLikeProjectRequest: boolean;
  wordCount: number;
  charCount: number;
  maxLength: number;
  warnings: string[];
}

export interface AnalysisResult {
  requestText: string;
  segments: TextSegment[];
  findings: Finding[];
  conflicts: ConflictItem[];
  questions: ClarificationQuestion[];
  briefSections: BriefSection[];
  checklist: ChecklistItem[];
  evidenceLock: EvidenceLockReport;
  validation: InputValidation;
  analyzedAt: string;
}
