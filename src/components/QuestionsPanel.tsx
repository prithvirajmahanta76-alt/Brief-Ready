import React, { useState } from 'react';
import type { ClarificationQuestion } from '../engine/types';

interface QuestionsPanelProps {
  questions: ClarificationQuestion[];
  onRecordAnswer: (questionId: string, answerText: string) => void;
}

const INITIAL_VISIBLE_COUNT = 5;

export const QuestionsPanel: React.FC<QuestionsPanelProps> = ({ questions, onRecordAnswer }) => {
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});

  const visibleQuestions = showAll ? questions : questions.slice(0, INITIAL_VISIBLE_COUNT);
  const hiddenCount = Math.max(0, questions.length - INITIAL_VISIBLE_COUNT);

  const copyQuestions = async () => {
    const lines = questions.map(
      (q, i) => `${i + 1}. [${q.priority}] ${q.question}`
    );
    const payload = `Before we lock the scope and timeline, could you clarify these points?\n\n${lines.join('\n\n')}`;
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = (qId: string) => {
    const text = (draftAnswers[qId] ?? '').trim();
    if (!text) return;
    onRecordAnswer(qId, text);
    setDraftAnswers((prev) => ({ ...prev, [qId]: '' }));
  };

  return (
    <div>
      <div className="pane-header">
        <p className="meta-text">
          Ranked by scope and acceptance first, then deadline and content, then preferences.
        </p>
        {questions.length > 0 && (
          <button type="button" className="btn btn-outlined btn-sm" onClick={copyQuestions}>
            {copied ? 'Copied' : 'Copy questions'}
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="row-detail" style={{ padding: '16px 0' }}>
          No open clarification questions. All tracked decisions are resolved.
        </p>
      ) : (
        <div className="row-list">
          {visibleQuestions.map((q, idx) => (
            <div key={q.id} className="row-item">
              <div className="row-meta">
                <span className="meta-tag">
                  #{idx + 1} • {q.priority} priority • {q.category}
                </span>
              </div>
              <p className="row-title">{q.question}</p>
              <p className="row-detail">Why this matters: {q.rationale}</p>

              {q.answered && q.answerText ? (
                <p
                  className="row-detail"
                  style={{ marginTop: '8px', fontFamily: 'var(--font-serif)', color: 'var(--confirmed-text)' }}
                >
                  Recorded client reply: &ldquo;{q.answerText}&rdquo;
                </p>
              ) : (
                <div className="answer-row">
                  <input
                    type="text"
                    className="text-input"
                    placeholder="Record client reply to update brief..."
                    value={draftAnswers[q.id] ?? ''}
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    aria-label={`Client answer for question ${idx + 1}`}
                  />
                  <button
                    type="button"
                    className="btn btn-outlined btn-sm"
                    onClick={() => handleApply(q.id)}
                  >
                    Apply reply
                  </button>
                </div>
              )}
            </div>
          ))}

          {hiddenCount > 0 && (
            <div style={{ paddingTop: '16px' }}>
              <button
                type="button"
                className="btn btn-outlined btn-sm"
                onClick={() => setShowAll((v) => !v)}
              >
                {showAll
                  ? `Show top ${INITIAL_VISIBLE_COUNT} questions`
                  : `Show ${hiddenCount} more question${hiddenCount === 1 ? '' : 's'}`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
