import React, { useState } from 'react';
import type { Classification, Finding, FindingCategory, SourceSpan } from '../engine/types';

interface FindingsPanelProps {
  findings: Finding[];
  selectedFindingId: string | null;
  pendingSelection: SourceSpan | null;
  onSelectSpan: (findingId: string, span: SourceSpan | null) => void;
  onReclassify: (findingId: string, nextClass: Classification) => void;
  onConfirmWithSelection: (findingId: string, span: SourceSpan) => void;
  onEditFinding: (findingId: string, title: string, detail: string) => void;
  onDeleteFinding: (findingId: string) => void;
  onAddManualFinding: (title: string, detail: string, category: FindingCategory) => void;
  onAnswerMissing: (findingId: string, answerText: string) => void;
}

function originLabel(origin: Finding['origin']): string {
  if (origin === 'client_request') return 'Client request';
  if (origin === 'client_reply') return 'Client reply';
  if (origin === 'not_in_request') return 'Not in request';
  return 'Added by you';
}

export const FindingsPanel: React.FC<FindingsPanelProps> = ({
  findings,
  selectedFindingId,
  pendingSelection,
  onSelectSpan,
  onReclassify,
  onConfirmWithSelection,
  onEditFinding,
  onDeleteFinding,
  onAddManualFinding,
  onAnswerMissing,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDetail, setEditDetail] = useState('');

  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newCategory, setNewCategory] = useState<FindingCategory>('features');

  const confirmed = findings.filter((f) => f.classification === 'confirmed');
  const unclear = findings.filter((f) => f.classification === 'unclear');
  const notClassified = findings.filter((f) => f.classification === 'not_classified');
  const missing = findings.filter((f) => f.classification === 'missing');

  const startEdit = (f: Finding) => {
    setEditingId(f.id);
    setEditTitle(f.title);
    setEditDetail(f.detail);
  };

  const saveEdit = (id: string) => {
    if (editTitle.trim()) {
      onEditFinding(id, editTitle.trim(), editDetail.trim());
    }
    setEditingId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddManualFinding(
      newTitle.trim(),
      newDetail.trim() || 'Added by you during review.',
      newCategory
    );
    setNewTitle('');
    setNewDetail('');
    setShowAddForm(false);
  };

  const handleSaveMissingAnswer = (findingId: string) => {
    if (!answerDraft.trim()) return;
    onAnswerMissing(findingId, answerDraft.trim());
    setAnswerDraft('');
    setAnsweringId(null);
  };

  const renderGroup = (label: string, items: Finding[]) => {
    if (items.length === 0) return null;
    return (
      <div>
        <h3 className="group-heading">
          {label} ({items.length})
        </h3>
        {items.map((f) => {
          const isSelected = selectedFindingId === f.id;
          const isEditing = editingId === f.id;

          return (
            <article
              key={f.id}
              tabIndex={0}
              className={`finding-row left-${f.classification} ${isSelected ? 'selected' : ''}`}
              data-testid={`finding-${f.classification}`}
              onClick={() => onSelectSpan(f.id, f.sourceSpan)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target === e.currentTarget) {
                  onSelectSpan(f.id, f.sourceSpan);
                }
              }}
            >
              <div className="finding-row-top">
                <span className="finding-title">{f.title}</span>
                <span className="finding-origin">{originLabel(f.origin)}</span>
              </div>

              {isEditing ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    className="text-input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    aria-label="Edit finding title"
                  />
                  <input
                    type="text"
                    className="text-input"
                    value={editDetail}
                    onChange={(e) => setEditDetail(e.target.value)}
                    aria-label="Edit finding detail"
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => saveEdit(f.id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-plain btn-sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {f.sourceSpan && (
                    <p className="finding-quote">&ldquo;{f.sourceSpan.quote}&rdquo;</p>
                  )}
                  {f.origin === 'client_reply' && f.replySpan && (
                    <p className="finding-quote">&ldquo;{f.replySpan.quote}&rdquo;</p>
                  )}
                  {f.detail && <p className="finding-detail">{f.detail}</p>}
                  {f.reason && f.reason !== f.detail && f.classification !== 'confirmed' && (
                    <p className="finding-detail">{f.reason}</p>
                  )}
                </>
              )}

              <div className="row-controls" onClick={(e) => e.stopPropagation()}>
                <label className="meta-text">
                  Label{' '}
                  <select
                    className="select-control"
                    value={f.classification}
                    onChange={(e) => onReclassify(f.id, e.target.value as Classification)}
                    aria-label={`Change label for ${f.title}`}
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="unclear">Unclear</option>
                    <option value="missing">Missing</option>
                    <option value="not_classified">Not classified</option>
                  </select>
                </label>
                {pendingSelection && f.classification !== 'confirmed' && (
                  <button
                    type="button"
                    className="btn btn-outlined btn-sm"
                    onClick={() => onConfirmWithSelection(f.id, pendingSelection)}
                  >
                    Confirm with selection
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-plain btn-sm"
                  onClick={() => startEdit(f)}
                  aria-label={`Edit ${f.title}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-plain btn-sm"
                  onClick={() => onDeleteFinding(f.id)}
                  aria-label={`Remove ${f.title}`}
                >
                  Remove
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      <div className="pane-header">
        <p className="meta-text">
          Select or focus any row to change its label, edit, or remove it.
        </p>
        <button
          type="button"
          className="btn btn-outlined btn-sm"
          onClick={() => setShowAddForm((v) => !v)}
        >
          Add note
        </button>
      </div>

      {pendingSelection && (
        <div className="notice-bar" style={{ marginBottom: '16px', marginTop: 0 }}>
          <span>
            Selected: &ldquo;{pendingSelection.quote}&rdquo;. Select an unclear item below and click{' '}
            <strong>Confirm with selection</strong>.
          </span>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          style={{
            paddingBottom: '16px',
            marginBottom: '16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <input
            type="text"
            className="text-input"
            placeholder="Note title (labelled Added by you)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="Manual note title"
          />
          <input
            type="text"
            className="text-input"
            placeholder="Details (optional)"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            aria-label="Manual note details"
          />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              className="select-control"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as FindingCategory)}
              aria-label="Manual note category"
            >
              <option value="pages">Pages</option>
              <option value="features">Features</option>
              <option value="deadline">Deadline</option>
              <option value="content">Content</option>
              <option value="responsibilities">Responsibilities</option>
              <option value="hosting">Hosting</option>
              <option value="budget">Budget</option>
              <option value="acceptance">Acceptance</option>
              <option value="exclusion">Exclusion</option>
            </select>
            <button type="submit" className="btn btn-primary btn-sm">
              Save note
            </button>
            <button
              type="button"
              className="btn btn-plain btn-sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {renderGroup('Confirmed', confirmed)}
      {renderGroup('Unclear', unclear)}
      {renderGroup('Not classified', notClassified)}

      {missing.length > 0 && (
        <div>
          <h3 className="group-heading">Open decisions — Missing ({missing.length})</h3>
          {missing.map((m) => (
            <div key={m.id} className="missing-row" data-testid="finding-missing">
              <div className="missing-top">
                <span className="finding-title">{m.title}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="finding-origin">{originLabel(m.origin)}</span>
                  <button
                    type="button"
                    className="btn btn-outlined btn-sm"
                    onClick={() => {
                      setAnsweringId(answeringId === m.id ? null : m.id);
                      setAnswerDraft('');
                    }}
                  >
                    Add answer
                  </button>
                </div>
              </div>
              {m.detail && <p className="finding-detail">{m.detail}</p>}

              {answeringId === m.id && (
                <div className="answer-row">
                  <input
                    type="text"
                    className="text-input"
                    placeholder="Record client reply..."
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    aria-label={`Answer for ${m.title}`}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSaveMissingAnswer(m.id)}
                  >
                    Save answer
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
