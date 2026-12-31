import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type {
  AnalysisResult,
  BriefSection,
  ChecklistItem,
  ClarificationQuestion,
  Finding,
} from '../src/engine/types.ts';
import { rebuildFromFindings } from '../src/engine/analyze.ts';

export interface SavedBriefSummary {
  id: string;
  title: string;
  requestPreview: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  evidenceLockPassed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedBriefRecord {
  id: string;
  title: string;
  analysis: AnalysisResult;
  createdAt: string;
  updatedAt: string;
}

export function initDatabase(dbPath?: string): DatabaseSync {
  const resolvedPath =
    dbPath ?? process.env.BRIEFREADY_DB_PATH ?? path.resolve(process.cwd(), 'data', 'briefready.db');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS briefs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      request_text TEXT NOT NULL,
      evidence_lock_passed INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS findings (
      id TEXT NOT NULL,
      brief_id TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      classification TEXT NOT NULL,
      category TEXT NOT NULL,
      origin TEXT NOT NULL,
      start_offset INTEGER,
      end_offset INTEGER,
      quote TEXT,
      vague_terms_json TEXT,
      reason TEXT,
      reply_text TEXT,
      reply_start_offset INTEGER,
      reply_end_offset INTEGER,
      reply_quote TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (brief_id, id),
      FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT NOT NULL,
      brief_id TEXT NOT NULL,
      question TEXT NOT NULL,
      priority TEXT NOT NULL,
      category TEXT NOT NULL,
      linked_finding_id TEXT NOT NULL,
      rationale TEXT NOT NULL,
      answered INTEGER NOT NULL DEFAULT 0,
      answer_text TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (brief_id, id),
      FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS brief_sections (
      id TEXT NOT NULL,
      brief_id TEXT NOT NULL,
      section_key TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      source_finding_ids_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (brief_id, id),
      FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT NOT NULL,
      brief_id TEXT NOT NULL,
      text TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      origin TEXT NOT NULL,
      linked_finding_id TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (brief_id, id),
      FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE
    );
  `);

  return db;
}

function insertChildren(db: DatabaseSync, briefId: string, analysis: AnalysisResult): void {
  const insertFinding = db.prepare(`
    INSERT INTO findings (
      id, brief_id, title, detail, classification, category, origin,
      start_offset, end_offset, quote, vague_terms_json, reason,
      reply_text, reply_start_offset, reply_end_offset, reply_quote, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  analysis.findings.forEach((f, idx) => {
    insertFinding.run(
      f.id,
      briefId,
      f.title,
      f.detail,
      f.classification,
      f.category,
      f.origin,
      f.sourceSpan?.startOffset ?? null,
      f.sourceSpan?.endOffset ?? null,
      f.sourceSpan?.quote ?? null,
      f.vagueTerms ? JSON.stringify(f.vagueTerms) : null,
      f.reason ?? null,
      f.replyText ?? null,
      f.replySpan?.startOffset ?? null,
      f.replySpan?.endOffset ?? null,
      f.replySpan?.quote ?? null,
      idx
    );
  });

  const insertQuestion = db.prepare(`
    INSERT INTO questions (
      id, brief_id, question, priority, category, linked_finding_id, rationale, answered, answer_text, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  analysis.questions.forEach((q, idx) => {
    insertQuestion.run(
      q.id,
      briefId,
      q.question,
      q.priority,
      q.category,
      q.linkedFindingId,
      q.rationale,
      q.answered ? 1 : 0,
      q.answerText ?? null,
      idx
    );
  });

  const insertSection = db.prepare(`
    INSERT INTO brief_sections (
      id, brief_id, section_key, title, content, source_finding_ids_json, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  analysis.briefSections.forEach((s, idx) => {
    insertSection.run(
      s.id,
      briefId,
      s.key,
      s.title,
      s.content,
      JSON.stringify(s.sourceFindingIds),
      idx
    );
  });

  const insertChecklist = db.prepare(`
    INSERT INTO checklist_items (
      id, brief_id, text, completed, origin, linked_finding_id, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  analysis.checklist.forEach((c, idx) => {
    insertChecklist.run(
      c.id,
      briefId,
      c.text,
      c.completed ? 1 : 0,
      c.origin,
      c.linkedFindingId ?? null,
      idx
    );
  });
}

export function listBriefs(db: DatabaseSync): SavedBriefSummary[] {
  const rows = db
    .prepare(`SELECT id, title, request_text, evidence_lock_passed, created_at, updated_at FROM briefs ORDER BY updated_at DESC`)
    .all() as Array<{
    id: string;
    title: string;
    request_text: string;
    evidence_lock_passed: number;
    created_at: string;
    updated_at: string;
  }>;

  const countStmt = db.prepare(
    `SELECT classification, COUNT(*) as cnt FROM findings WHERE brief_id = ? GROUP BY classification`
  );

  return rows.map((r) => {
    const counts = countStmt.all(r.id) as Array<{ classification: string; cnt: number }>;
    const map = new Map(counts.map((c) => [c.classification, Number(c.cnt)]));
    return {
      id: r.id,
      title: r.title,
      requestPreview: r.request_text.slice(0, 100) + (r.request_text.length > 100 ? '...' : ''),
      confirmedCount: map.get('confirmed') ?? 0,
      unclearCount: map.get('unclear') ?? 0,
      missingCount: map.get('missing') ?? 0,
      evidenceLockPassed: Boolean(r.evidence_lock_passed),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  });
}

export function getBriefById(db: DatabaseSync, id: string): SavedBriefRecord | null {
  const briefRow = db
    .prepare(`SELECT id, title, request_text, evidence_lock_passed, created_at, updated_at FROM briefs WHERE id = ?`)
    .get(id) as
    | {
        id: string;
        title: string;
        request_text: string;
        evidence_lock_passed: number;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  if (!briefRow) return null;

  const findingRows = db
    .prepare(`SELECT * FROM findings WHERE brief_id = ? ORDER BY sort_order ASC`)
    .all(id) as Array<Record<string, unknown>>;

  const findings: Finding[] = findingRows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    detail: String(row.detail),
    classification: row.classification as Finding['classification'],
    category: row.category as Finding['category'],
    origin: row.origin as Finding['origin'],
    sourceSpan:
      row.start_offset !== null && row.end_offset !== null && row.quote !== null
        ? {
            startOffset: Number(row.start_offset),
            endOffset: Number(row.end_offset),
            quote: String(row.quote),
          }
        : null,
    vagueTerms: row.vague_terms_json ? (JSON.parse(String(row.vague_terms_json)) as string[]) : undefined,
    reason: row.reason ? String(row.reason) : undefined,
    replyText: row.reply_text ? String(row.reply_text) : undefined,
    replySpan:
      row.reply_start_offset !== null &&
      row.reply_start_offset !== undefined &&
      row.reply_end_offset !== null &&
      row.reply_end_offset !== undefined &&
      row.reply_quote !== null &&
      row.reply_quote !== undefined
        ? {
            startOffset: Number(row.reply_start_offset),
            endOffset: Number(row.reply_end_offset),
            quote: String(row.reply_quote),
          }
        : null,
  }));

  const questionRows = db
    .prepare(`SELECT * FROM questions WHERE brief_id = ? ORDER BY sort_order ASC`)
    .all(id) as Array<Record<string, unknown>>;

  const questions: ClarificationQuestion[] = questionRows.map((row) => ({
    id: String(row.id),
    question: String(row.question),
    priority: row.priority as ClarificationQuestion['priority'],
    category: row.category as ClarificationQuestion['category'],
    linkedFindingId: String(row.linked_finding_id),
    rationale: String(row.rationale),
    answered: Boolean(row.answered),
    answerText: row.answer_text ? String(row.answer_text) : undefined,
  }));

  const sectionRows = db
    .prepare(`SELECT * FROM brief_sections WHERE brief_id = ? ORDER BY sort_order ASC`)
    .all(id) as Array<Record<string, unknown>>;

  const briefSections: BriefSection[] = sectionRows.map((row) => ({
    id: String(row.id),
    key: String(row.section_key),
    title: String(row.title),
    content: String(row.content),
    sourceFindingIds: JSON.parse(String(row.source_finding_ids_json)) as string[],
  }));

  const checklistRows = db
    .prepare(`SELECT * FROM checklist_items WHERE brief_id = ? ORDER BY sort_order ASC`)
    .all(id) as Array<Record<string, unknown>>;

  const checklist: ChecklistItem[] = checklistRows.map((row) => ({
    id: String(row.id),
    text: String(row.text),
    completed: Boolean(row.completed),
    origin: row.origin as ChecklistItem['origin'],
    linkedFindingId: row.linked_finding_id ? String(row.linked_finding_id) : undefined,
  }));

  // Re-verify Evidence Lock & conflicts on load
  const rebuilt = rebuildFromFindings(
    {
      requestText: briefRow.request_text,
      segments: [],
      findings,
      conflicts: [],
      questions,
      briefSections,
      checklist,
      evidenceLock: {
        passed: Boolean(briefRow.evidence_lock_passed),
        totalConfirmed: 0,
        clientRequestConfirmed: 0,
        clientReplyConfirmed: 0,
        addedByYouCount: 0,
        violations: [],
      },
      validation: {
        isValid: true,
        isEmpty: false,
        tooShort: false,
        tooLong: false,
        looksLikeProjectRequest: true,
        wordCount: briefRow.request_text.trim().split(/\s+/).length,
        charCount: briefRow.request_text.length,
        maxLength: 20000,
        warnings: [],
      },
      analyzedAt: briefRow.updated_at,
    },
    findings,
    questions
  );

  // Preserve custom-edited brief sections and checklist items stored in DB
  rebuilt.briefSections = briefSections;
  rebuilt.checklist = checklist;

  return {
    id: briefRow.id,
    title: briefRow.title,
    analysis: rebuilt,
    createdAt: briefRow.created_at,
    updatedAt: briefRow.updated_at,
  };
}

export function createBrief(
  db: DatabaseSync,
  title: string,
  analysis: AnalysisResult
): SavedBriefRecord {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO briefs (id, title, request_text, evidence_lock_passed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, title, analysis.requestText, analysis.evidenceLock.passed ? 1 : 0, now, now);

    insertChildren(db, id, analysis);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getBriefById(db, id)!;
}

export function updateBrief(
  db: DatabaseSync,
  id: string,
  title: string,
  analysis: AnalysisResult
): SavedBriefRecord | null {
  const existing = db.prepare(`SELECT id FROM briefs WHERE id = ?`).get(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE briefs SET title = ?, request_text = ?, evidence_lock_passed = ?, updated_at = ? WHERE id = ?`
    ).run(title, analysis.requestText, analysis.evidenceLock.passed ? 1 : 0, now, id);

    db.prepare(`DELETE FROM findings WHERE brief_id = ?`).run(id);
    db.prepare(`DELETE FROM questions WHERE brief_id = ?`).run(id);
    db.prepare(`DELETE FROM brief_sections WHERE brief_id = ?`).run(id);
    db.prepare(`DELETE FROM checklist_items WHERE brief_id = ?`).run(id);

    insertChildren(db, id, analysis);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getBriefById(db, id);
}

export function deleteBrief(db: DatabaseSync, id: string): boolean {
  const info = db.prepare(`DELETE FROM briefs WHERE id = ?`).run(id);
  return Number(info.changes) > 0;
}
