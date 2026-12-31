import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  FileQuestion,
  Lock,
  Plus,
  Search,
  Trash2,
  Edit3,
  Link2,
} from 'lucide-react';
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
    <section className="card" aria-labelledby="findings-heading">
      <div className="card-header">
        <h2 id="findings-heading" className="card-title">
          <Lock size={18} aria-hidden="true" />
          Findings &amp; Evidence Lock
        </h2>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowAddForm((v) => !v)}
        >
          <Plus size={14} aria-hidden="true" />
          Add Note
        </button>
      </div>

      <p className="finding-detail" style={{ marginBottom: '0.75rem', fontSize: '0.78rem' }}>
        <strong>Confirmed</strong> means the request or client reply states it — not that it is
        feasible or contractually agreed. Items typed by you are labelled{' '}
        <strong>Added by you</strong> and cannot be marked Confirmed without client words.
      </p>

      {pendingSelection && (
        <div className="warning-banner" style={{ marginBottom: '0.75rem', background: 'var(--teal-50)', borderColor: '#5eead4', color: 'var(--teal-700)' }}>
          <Link2 size={15} aria-hidden="true" />
          <span>
            Selected text: &ldquo;{pendingSelection.quote}&rdquo; [{pendingSelection.startOffset}:
            {pendingSelection.endOffset}]. Click <strong>Confirm with Selection</strong> on any item below.
          </span>
        </div>
      )}

      {showAddForm && (
        <form className="brief-section" onSubmit={handleAddSubmit} style={{ marginBottom: '0.9rem' }}>
          <h4>Add Note (labelled &ldquo;Added by you&rdquo;, Unclear until client confirms)</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="select-sm"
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
                Save Note
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="tab-bar" role="tablist" aria-label="Filter findings by label">
        {(['all', 'confirmed', 'unclear', 'missing', 'not_classified'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            className={`tab-btn ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {classificationLabel(tab as Classification)} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="finding-list">
        {visibleFindings.length === 0 ? (
          <p className="finding-detail">No findings with this label.</p>
        ) : (
          visibleFindings.map((f) => {
            const isSelected = selectedFindingId === f.id;
            const isEditing = editingId === f.id;

            return (
              <article
                key={f.id}
                className={`finding-card ${isSelected ? 'selected' : ''}`}
                data-testid={`finding-${f.classification}`}
              >
                <div className="finding-top">
                  <div className="finding-badges">
                    <span className={`badge badge-${f.classification}`}>
                      {f.classification === 'confirmed' && <CheckCircle2 size={12} aria-hidden="true" />}
                      {f.classification === 'unclear' && <HelpCircle size={12} aria-hidden="true" />}
                      {f.classification === 'missing' && <AlertCircle size={12} aria-hidden="true" />}
                      {f.classification === 'not_classified' && <FileQuestion size={12} aria-hidden="true" />}
                      {classificationLabel(f.classification)}
                    </span>
                    <span className="badge badge-category">{f.category}</span>
                    <span className={`badge ${f.origin === 'added_by_you' ? 'badge-manual' : 'badge-category'}`}>
                      {originLabel(f.origin)}
                    </span>
                  </div>
                </div>

                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.4rem' }}>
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
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(f.id)}>
                        Save
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="finding-title">{f.title}</h3>
                    <p className="finding-detail">{f.detail}</p>
                    {f.reason && f.classification !== 'confirmed' && (
                      <p className="finding-detail" style={{ color: 'var(--amber-700)', marginTop: '0.25rem' }}>
                        {f.reason}
                      </p>
                    )}
                  </>
                )}

                {f.sourceSpan && (
                  <div>
                    <button
                      type="button"
                      className="source-quote-btn"
                      onClick={() => onSelectSpan(f.id, f.sourceSpan)}
                      title="Highlight exact phrase in original request"
                    >
                      <Search size={12} aria-hidden="true" />
                      Client request: &ldquo;{f.sourceSpan.quote}&rdquo; [{f.sourceSpan.startOffset}:
                      {f.sourceSpan.endOffset}]
                    </button>
                  </div>
                )}

                {f.origin === 'client_reply' && f.replySpan && (
                  <p className="finding-detail" style={{ color: 'var(--teal-700)', marginTop: '0.35rem' }}>
                    <strong>Client reply [{f.replySpan.startOffset}:{f.replySpan.endOffset}]:</strong>{' '}
                    &ldquo;{f.replySpan.quote}&rdquo;
                  </p>
                )}

                <div className="finding-actions">
                  <label style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                    Label:{' '}
                    <select
                      className="select-sm"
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
                      className="btn btn-primary btn-sm"
                      onClick={() => onConfirmWithSelection(f.id, pendingSelection)}
                    >
                      <Link2 size={12} aria-hidden="true" />
                      Confirm with Selection
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => startEdit(f)}
                    aria-label={`Edit ${f.title}`}
                  >
                    <Edit3 size={12} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDeleteFinding(f.id)}
                    aria-label={`Remove ${f.title}`}
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};
