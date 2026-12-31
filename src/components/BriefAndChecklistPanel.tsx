import React, { useState } from 'react';
import type { BriefSection, ChecklistItem } from '../engine/types';

interface BriefPanelProps {
  sections: BriefSection[];
  checklist: ChecklistItem[];
  onUpdateSection: (sectionId: string, content: string) => void;
}

export const BriefPanel: React.FC<BriefPanelProps> = ({
  sections,
  checklist,
  onUpdateSection,
}) => {
  const [copied, setCopied] = useState(false);

  const buildMarkdown = () => {
    const briefMd = sections.map((s) => `## ${s.title}\n\n${s.content}`).join('\n\n');
    const chkMd = checklist
      .map((c) => `- [${c.completed ? 'x' : ' '}] ${c.text}`)
      .join('\n');
    return `# BriefReady — Project Brief\n\n${briefMd}\n\n## Action Checklist\n\n${chkMd}\n`;
  };

  const handleCopyBrief = async () => {
    await navigator.clipboard.writeText(buildMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project-brief.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="pane-header">
        <p className="meta-text">Generated only from the structured findings list.</p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyBrief}>
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button type="button" className="btn btn-outlined btn-sm" onClick={handleDownloadMarkdown}>
            Export .md
          </button>
        </div>
      </div>

      <div className="row-list">
        {sections.map((section) => (
          <div key={section.id} className="row-item">
            <h3 className="row-title">{section.title}</h3>
            <textarea
              className="brief-textarea"
              value={section.content}
              onChange={(e) => onUpdateSection(section.id, e.target.value)}
              aria-label={section.title}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

interface ChecklistPanelProps {
  checklist: ChecklistItem[];
  onToggleChecklist: (itemId: string) => void;
  onAddChecklistItem: (text: string) => void;
  onRemoveChecklistItem: (itemId: string) => void;
}

export const ChecklistPanel: React.FC<ChecklistPanelProps> = ({
  checklist,
  onToggleChecklist,
  onAddChecklistItem,
  onRemoveChecklistItem,
}) => {
  const [newTask, setNewTask] = useState('');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onAddChecklistItem(newTask.trim());
    setNewTask('');
  };

  return (
    <div>
      <form onSubmit={handleAddTask} className="answer-row" style={{ marginBottom: '16px' }}>
        <input
          type="text"
          className="text-input"
          placeholder="Add checklist item..."
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          aria-label="New checklist item"
        />
        <button type="submit" className="btn btn-outlined btn-sm">
          Add item
        </button>
      </form>

      <div className="row-list">
        {checklist.map((item) => (
          <div key={item.id} className={`checklist-row ${item.completed ? 'completed' : ''}`}>
            <input
              type="checkbox"
              checked={item.completed}
              onChange={() => onToggleChecklist(item.id)}
              aria-label={item.text}
            />
            <span style={{ flex: 1, fontSize: 'var(--text-sm)' }}>{item.text}</span>
            <button
              type="button"
              className="btn btn-plain btn-sm"
              onClick={() => onRemoveChecklistItem(item.id)}
              aria-label={`Remove ${item.text}`}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
