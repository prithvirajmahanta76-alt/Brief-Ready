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

  const openQuestions = questions.filter((q) => !q.answered);
  const answeredQuestions = questions.filter((q) => q.answered);
  const visibleOpen = showAll ? openQuestions : openQuestions.slice(0, INITIAL_VISIBLE_COUNT);
  const hiddenCount = Math.max(0, openQuestions.length - INITIAL_VISIBLE_COUNT);

  const buildEmailBody = () => {
    const lines = openQuestions.map((q, i) => `${i + 1}. ${q.question}`);
    return `Hi,\n\nThanks for sending this over. Before we confirm the scope and timeline, could you clarify these points?\n\n${lines.join('\n\n')}\n\nThanks!`;
  };

  const copyQuestions = async () => {
    await navigator.clipboard.writeText(buildEmailBody());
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
        <h2 className="section-title" style={{ marginBottom: 0 }}>
          Message to send
        </h2>
        {openQuestions.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={copyQuestions}>
            {copied ? 'Copied' : 'Copy message'}
          </button>
        )}
      </div>

      {openQuestions.length === 0 ? (
        <p className="finding-detail" style={{ padding: '16px 0' }}>
          No open clarification questions remain.
        </p>
      ) : (
        <>
          <div className="message-draft">
            <p>Hi,</p>
            <p style={{ marginTop: '8px' }}>
              Thanks for sending this over. Before we confirm the scope and timeline, could you
              clarify these points?
            </p>
            <ol className="message-list">
              {visibleOpen.map((q) => (
                <li key={q.id}>{q.question}</li>
              ))}
            </ol>
            <p>Thanks!</p>

            {hiddenCount > 0 && (
              <div style={{ marginTop: '12px' }}>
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

          <div style={{ marginTop: '24px' }}>
            <h3 className="group-heading">Record client replies</h3>
            {visibleOpen.map((q, idx) => (
              <div key={`reply-${q.id}`} className="finding-row" style={{ borderLeftColor: 'var(--border-color)', cursor: 'default' }}>
                <p className="finding-detail" style={{ color: 'var(--text-primary)', marginTop: 0 }}>
                  {idx + 1}. {q.question}
                </p>
                <div className="answer-row">
                  <input
                    type="text"
                    className="text-input"
                    placeholder="Paste client reply here..."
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
              </div>
            ))}
          </div>
        </>
      )}

      {answeredQuestions.length > 0 && (
        <div style={{ marginTop: '24px' }}>
          <h3 className="group-heading">Recorded replies ({answeredQuestions.length})</h3>
          {answeredQuestions.map((q) => (
            <div key={q.id} className="finding-row left-confirmed" style={{ cursor: 'default' }}>
              <p className="finding-title" style={{ fontSize: '14px' }}>
                {q.question}
              </p>
              <p className="finding-quote">Recorded client reply: &ldquo;{q.answerText}&rdquo;</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
