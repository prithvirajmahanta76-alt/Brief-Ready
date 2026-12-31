import { generateBriefSections, generateChecklist } from './briefGenerator';
import { enforceEvidenceLock } from './evidenceLock';
import { detectMissingGaps } from './gapCheck';
import { generateQuestions } from './questions';
import { detectConflicts, extractFindingsFromSegments } from './rules';
import { segmentRequestText } from './segmenter';
import {
  MAX_REQUEST_LENGTH,
  type AnalysisResult,
  type ClarificationQuestion,
  type Finding,
  type InputValidation,
} from './types';

const DIGITAL_PROJECT_SIGNAL_REGEX =
  /\b(?:web\s*site|website|site|web\s*app|app(?:lication)?|page|pages|landing|menu|form|blog|shop|store|e-?commerce|checkout|cart|login|account|signup|sign\s*up|dashboard|portal|booking|reservation|gallery|portfolio|newsletter|cms|wordpress|shopify|webflow|react|next\.?js|figma|logo|brand(?:ing)?|design|redesign|redo|ui|ux|api|database|backend|frontend|hosting|domain|seo|mobile|ios|android|build|create|develop|launch|deploy|budget|deadline|copy|photos|images|fix|update|feature|project)\b/i;

export function looksLikeDigitalProjectRequest(requestText: string): boolean {
  return DIGITAL_PROJECT_SIGNAL_REGEX.test(requestText);
}

export function validateInput(requestText: string): InputValidation {
  const trimmed = requestText.trim();
  const charCount = requestText.length;
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const warnings: string[] = [];
  const isEmpty = !trimmed;
  const tooShort = !isEmpty && wordCount < 3;
  const tooLong = charCount > MAX_REQUEST_LENGTH;
  const looksLikeProjectRequest = !isEmpty && looksLikeDigitalProjectRequest(trimmed);

  if (isEmpty) {
    warnings.push('Paste a client request, email, or chat message (at least 3 words) to analyse.');
  } else if (tooShort && !looksLikeProjectRequest) {
    warnings.push('Request is too short to extract a brief. Paste a full sentence or message.');
  } else if (!looksLikeProjectRequest) {
    warnings.push(
      'This does not appear to be a digital project request (such as a website, app, or design brief).'
    );
  }

  if (tooLong) {
    warnings.push(`Request exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()} character limit. Shorten it before analysing.`);
  }

  return {
    isValid: !isEmpty && !tooLong,
    isEmpty,
    tooShort,
    tooLong,
    looksLikeProjectRequest,
    wordCount,
    charCount,
    maxLength: MAX_REQUEST_LENGTH,
    warnings,
  };
}

export function analyzeRequest(requestText: string): AnalysisResult {
  const validation = validateInput(requestText);
  if (!validation.isValid) {
    return {
      requestText,
      segments: [],
      findings: [],
      conflicts: [],
      questions: [],
      briefSections: [],
      checklist: [],
      evidenceLock: {
        passed: true,
        totalConfirmed: 0,
        clientRequestConfirmed: 0,
        clientReplyConfirmed: 0,
        addedByYouCount: 0,
        violations: [],
      },
      validation,
      analyzedAt: new Date().toISOString(),
    };
  }

  const segments = segmentRequestText(requestText);
  const extracted = extractFindingsFromSegments(requestText, segments);
  const { conflicts, conflictFindings } = detectConflicts(extracted);
  const gaps = detectMissingGaps(extracted);
  const allRawFindings = [...extracted, ...conflictFindings, ...gaps];

  const { sanitizedFindings, report } = enforceEvidenceLock(requestText, allRawFindings);
  const questions = generateQuestions(sanitizedFindings, conflicts);
  const briefSections = generateBriefSections(sanitizedFindings);
  const checklist = generateChecklist(sanitizedFindings);

  return {
    requestText,
    segments,
    findings: sanitizedFindings,
    conflicts,
    questions,
    briefSections,
    checklist,
    evidenceLock: report,
    validation,
    analyzedAt: new Date().toISOString(),
  };
}

export function rebuildFromFindings(
  prev: AnalysisResult,
  updatedFindings: Finding[],
  updatedQuestions?: ClarificationQuestion[]
): AnalysisResult {
  const { sanitizedFindings, report } = enforceEvidenceLock(prev.requestText, updatedFindings);
  const { conflicts } = detectConflicts(sanitizedFindings);
  const questions = generateQuestions(
    sanitizedFindings,
    conflicts,
    updatedQuestions ?? prev.questions
  );
  const briefSections = generateBriefSections(sanitizedFindings);
  const checklist = generateChecklist(sanitizedFindings);

  return {
    ...prev,
    findings: sanitizedFindings,
    conflicts,
    questions,
    briefSections,
    checklist,
    evidenceLock: report,
  };
}
