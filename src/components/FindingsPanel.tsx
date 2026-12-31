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
}

function originLabel(origin: Finding['origin']): string {
  if (origin === 'client_request') return 'Client request';
  if (origin === 'client_reply') return 'Client reply';
  return 'Added by you';
}

function classificationLabel(c: Classification): string {
  if (c === 'not_classified') return 'Not classified';
  return c.charAt(0).toUpperCase() + c.slice(1);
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
}) => {
  const [filter, setFilter] = useState<'all' | Classification>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDetail, setEditDetail] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newCategory, setNewCategory] = useState<FindingCategory>('features');

  const counts = {
    all: findings.length,
    confirmed: findings.filter((f) => f.classification === 'confirmed').length,
    unclear: findings.filter((f) => f.classification === 'unclear').length,
    missing: findings.filter((f) => f.classification === 'missing').length,
    not_classified: findings.filter((f) => f.classification === 'not_classified').length,
  };

  const visibleFindings =
    filter === 'all' ? findings : findings.filter((f) => f.classification === filter);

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
      newDetail.trim() || 'Added by you during review (unconfirmed until client agrees).',
      newCategory
    );
    setNewTitle('');
    setNewDetail('');
    setShowAddForm(false);
  };

  return (
    <div>
      <div className="pane-header">
        <p className="meta-text">
          Confirmed means the request or client reply states it, not that it is feasible or agreed.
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
        <div className="notice-bar" style={{ marginBottom: '16px' }}>
          Selected text: &ldquo;{pendingSelection.quote}&rdquo; [{pendingSelection.startOffset}:
          {pendingSelection.endOffset}]. Choose <strong>Confirm with selection</strong> on any item
          below.
        </div>
      )}

      {showAddForm && (
        <form className="inline-form" onSubmit={handleAddSubmit}>
          <span className="row-title">Add note (labelled Added by you)</span>
          <input
            type="text"
            className="text-input"
            placeholder="Requirement or note (e.g., Clarify hosting provider)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="Manual note title"
          />
          <input
            type="text"
            className="text-input"
            placeholder="Details or context (optional)"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            aria-label="Manual note details"
          />
          <div className="row-actions">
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

      <div className="sub-filter-bar" role="tablist" aria-label="Filter findings by label">
        {(['all', 'confirmed', 'unclear', 'missing', 'not_classified'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            className={`filter-btn ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab === 'all' ? 'All' : classificationLabel(tab)} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="row-list">
        {visibleFindings.length === 0 ? (
          <p className="row-detail" style={{ padding: '16px 0' }}>
            No findings with this label.
          </p>
        ) : (
          visibleFindings.map((f) => {
            const isSelected = selectedFindingId === f.id;
            const isEditing = editingId === f.id;

            return (
              <article
                key={f.id}
                className={`row-item ${isSelected ? 'selected' : ''}`}
                data-testid={`finding-${f.classification}`}
              >
                <div className="row-meta">
                  <span className={`status-label status-${f.classification}`}>
                    {classificationLabel(f.classification)}
                  </span>
                  <span className="meta-tag">{f.category}</span>
                  <span className="meta-tag">• {originLabel(f.origin)}</span>
                </div>

                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                    <div className="row-actions">
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(f.id)}>
                        Save
                      </button>
                      <button type="button" className="btn btn-plain btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="row-title">{f.title}</h3>
                    <p className="row-detail">{f.detail}</p>
                    {f.reason && f.reason !== f.detail && f.classification !== 'confirmed' && (
                      <p className="row-detail" style={{ marginTop: '4px' }}>
                        {f.reason}
                      </p>
                    )}
                  </>
                )}

                {f.sourceSpan && (
                  <div>
                    <button
                      type="button"
                      className="quote-btn"
                      onClick={() => onSelectSpan(f.id, f.sourceSpan)}
                      title="Highlight exact phrase in client request"
                    >
                      Client request: &ldquo;{f.sourceSpan.quote}&rdquo; [{f.sourceSpan.startOffset}:
                      {f.sourceSpan.endOffset}]
                    </button>
                  </div>
                )}

                {f.origin === 'client_reply' && f.replySpan && (
                  <p className="row-detail" style={{ marginTop: '6px', fontFamily: 'var(--font-serif)' }}>
                    Client reply [{f.replySpan.startOffset}:{f.replySpan.endOffset}]: &ldquo;
                    {f.replySpan.quote}&rdquo;
                  </p>
                )}

                <div className="row-actions">
                  <label className="meta-text">
                    Label{' '}
                    <select
                      className="select-control"
                      style={{ height: '30px', fontSize: '12px' }}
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
          })
        )}
      </div>
    </div>
  );
};
