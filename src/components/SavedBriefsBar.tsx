import React, { useState } from 'react';
import type { SavedBriefSummary } from '../api/briefsApi';

interface SavedBriefsBarProps {
  apiOnline: boolean;
  savedBriefs: SavedBriefSummary[];
  activeBriefId: string | null;
  activeTitle: string;
  canSave: boolean;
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
  canSave,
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
    <section className="local-db-bar" aria-labelledby="db-bar-heading">
      <div className="pane-header" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span id="db-bar-heading" className="meta-text" style={{ fontWeight: 600 }}>
            {apiOnline ? 'Local SQLite database (127.0.0.1)' : 'Local API offline (browser-only)'}
          </span>
          {apiOnline && canSave && (
            <>
              <input
                type="text"
                className="text-input"
                style={{ width: '200px', flex: 'none' }}
                placeholder="Brief title"
                value={activeTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                aria-label="Brief title for saving"
              />
              <button
                type="button"
                className="btn btn-outlined btn-sm"
                onClick={handleSaveClick}
                disabled={saving}
              >
                {saving ? 'Saving...' : activeBriefId ? 'Update saved brief' : 'Save'}
              </button>
            </>
          )}
        </div>

        {apiOnline && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-outlined btn-sm"
              onClick={() => setShowList((v) => !v)}
            >
              Saved briefs ({savedBriefs.length})
            </button>
            <button
              type="button"
              className="btn btn-plain btn-sm"
              onClick={onRefresh}
              aria-label="Refresh saved briefs"
            >
              Refresh
            </button>
          </div>
        )}
      </div>

      {apiOnline && (
        <p className="meta-text" style={{ marginTop: '8px' }}>
          Nothing is sent or stored until you click Save. Saving stores the request text in a
          database on this computer.
        </p>
      )}

      {apiOnline && showList && (
        <div className="row-list" style={{ marginTop: '8px', borderTop: '1px solid var(--border-color)' }}>
          {savedBriefs.length === 0 ? (
            <p className="row-detail" style={{ padding: '8px 0' }}>
              No saved briefs yet.
            </p>
          ) : (
            savedBriefs.map((b) => (
              <div key={b.id} className="row-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <div className="row-title" style={{ fontSize: 'var(--text-sm)' }}>{b.title}</div>
                  <div className="meta-text">
                    {b.confirmedCount} confirmed • {b.unclearCount} unclear • {b.missingCount} missing
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-outlined btn-sm" onClick={() => onLoad(b.id)}>
                    Load
                  </button>
                  <button
                    type="button"
                    className="btn btn-plain btn-sm"
                    onClick={() => onDelete(b.id)}
                    aria-label={`Delete ${b.title}`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};
