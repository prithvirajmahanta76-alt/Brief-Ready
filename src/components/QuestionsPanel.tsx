import React, { useState } from 'react';
import { Copy, Check, MessageSquareWarning, Send, ChevronDown, ChevronUp } from 'lucide-react';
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
      (q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
    );
    const payload = `Hi! Before we lock the scope and timeline, could you clarify these quick questions?\n\n${lines.join('\n\n')}`;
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
    <section className="card" aria-labelledby="questions-heading">
      <div className="card-header">
        <h2 id="questions-heading" className="card-title">
          <MessageSquareWarning size={18} aria-hidden="true" />
          Clarification Questions ({questions.length})
        </h2>
        {questions.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyQuestions}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied!' : 'Copy Questions'}
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="finding-detail">No open clarification questions. All tracked decisions are resolved.</p>
      ) : (
        <>
          {visibleQuestions.map((q, idx) => (
            <div key={q.id} className={`question-card ${q.answered ? 'answered' : ''}`}>
              <div className="question-header">
                <span
                  className={`badge ${
                    q.priority === 'high'
                      ? 'badge-missing'
                      : q.priority === 'medium'
                        ? 'badge-unclear'
                        : 'badge-category'
                  }`}
                >
                  #{idx + 1} • {q.priority} priority
                </span>
                <span className="badge badge-category">{q.category}</span>
              </div>
              <p className="question-text">{q.question}</p>
              <p className="question-rationale">Why this matters: {q.rationale}</p>

              {q.answered && q.answerText ? (
                <p className="finding-detail" style={{ color: 'var(--teal-700)', fontWeight: 600 }}>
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
                    className="btn btn-primary btn-sm"
                    onClick={() => handleApply(q.id)}
                  >
                    <Send size={13} aria-hidden="true" />
                    Apply Reply
                  </button>
                </div>
              )}
            </div>
          ))}

          {hiddenCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%' }}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? (
                <>
                  <ChevronUp size={14} aria-hidden="true" />
                  Show top {INITIAL_VISIBLE_COUNT} questions
                </>
              ) : (
                <>
                  <ChevronDown size={14} aria-hidden="true" />
                  Show {hiddenCount} more question{hiddenCount === 1 ? '' : 's'}
                </>
              )}
            </button>
          )}
        </>
      )}
    </section>
  );
};
