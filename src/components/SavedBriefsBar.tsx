import React, { useState } from 'react';
import { Database, FolderOpen, Save, Trash2, RefreshCw } from 'lucide-react';
import type { SavedBriefSummary } from '../api/briefsApi';

interface SavedBriefsBarProps {
  apiOnline: boolean;
  savedBriefs: SavedBriefSummary[];
  activeBriefId: string | null;
  activeTitle: string;
  onTitleChange: (title: string) => void;
  onSave: () => Promise<void>;
  onLoad: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export const SavedBriefsBar: React.FC<SavedBriefsBarProps> = ({
  apiOnline,
  savedBriefs,
  activeBriefId,
  activeTitle,
  onTitleChange,
  onSave,
  onLoad,
  onDelete,
  onRefresh,
}) => {
  const [saving, setSaving] = useState(false);
  const [showList, setShowList] = useState(false);

  const handleSaveClick = async () => {
    setSaving(true);
    try {
      await onSave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card" aria-labelledby="db-bar-heading" style={{ padding: '0.9rem 1.25rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span
            id="db-bar-heading"
            className={`badge ${apiOnline ? 'badge-confirmed' : 'badge-category'}`}
          >
            <Database size={12} aria-hidden="true" />
            {apiOnline ? 'Local SQLite Mode (127.0.0.1)' : 'Local API Offline (Browser-Only)'}
          </span>

          {apiOnline && (
            <>
              <input
                type="text"
                className="text-input"
                style={{ width: '210px', maxWidth: '100%' }}
                placeholder="Brief title (e.g. Bakery Site)"
                value={activeTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                aria-label="Brief title for saving"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveClick}
                disabled={saving}
              >
                <Save size={14} aria-hidden="true" />
                {saving ? 'Saving...' : activeBriefId ? 'Update Saved Brief' : 'Save to Database'}
              </button>
            </>
          )}
        </div>

        {apiOnline && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowList((v) => !v)}
            >
              <FolderOpen size={14} aria-hidden="true" />
              Saved Briefs ({savedBriefs.length})
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onRefresh}
              aria-label="Refresh saved briefs"
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {apiOnline && (
        <p className="finding-detail" style={{ marginTop: '0.5rem', fontSize: '0.76rem' }}>
          Nothing is sent or stored until you click Save. Saving stores the request text and brief
          in a local SQLite database on this computer (<code>127.0.0.1</code>).
        </p>
      )}

      {apiOnline && showList && (
        <div style={{ marginTop: '0.85rem', borderTop: '1px solid var(--slate-200)', paddingTop: '0.75rem' }}>
          {savedBriefs.length === 0 ? (
            <p className="finding-detail">
              No briefs saved in SQLite yet. Click &ldquo;Save to Database&rdquo; to store the current brief.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {savedBriefs.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border:
                      activeBriefId === b.id
                        ? '1px solid var(--teal-500)'
                        : '1px solid var(--slate-200)',
                    background: activeBriefId === b.id ? 'var(--teal-50)' : 'var(--slate-50)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.88rem' }}>{b.title}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                      {b.confirmedCount} confirmed • {b.unclearCount} unclear • {b.missingCount}{' '}
                      missing • Updated {new Date(b.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onLoad(b.id)}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDelete(b.id)}
                      aria-label={`Delete ${b.title}`}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
