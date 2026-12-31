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

export function validateInput(requestText: string): InputValidation {
  const trimmed = requestText.trim();
  const charCount = requestText.length;
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const warnings: string[] = [];
  const isEmpty = !trimmed;
  const tooShort = !isEmpty && wordCount < 3;
  const tooLong = charCount > MAX_REQUEST_LENGTH;

  if (isEmpty) {
    warnings.push('Paste a client request, email, or chat message (at least 3 words) to analyse.');
  } else if (tooShort) {
    warnings.push('Request is too short to extract a brief. Paste a full sentence or message.');
  }

  if (tooLong) {
    warnings.push(`Request exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()} character limit. Shorten it before analysing.`);
  }

  return {
    isValid: !isEmpty && !tooLong,
    isEmpty,
    tooShort,
    tooLong,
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
