import React, { useState } from 'react';
import { ClipboardCheck, Copy, Check, Download, Plus, Trash2 } from 'lucide-react';
import type { BriefSection, ChecklistItem } from '../engine/types';

interface BriefAndChecklistPanelProps {
  sections: BriefSection[];
  checklist: ChecklistItem[];
  onUpdateSection: (sectionId: string, content: string) => void;
  onToggleChecklist: (itemId: string) => void;
  onAddChecklistItem: (text: string) => void;
  onRemoveChecklistItem: (itemId: string) => void;
}

export const BriefAndChecklistPanel: React.FC<BriefAndChecklistPanelProps> = ({
  sections,
  checklist,
  onUpdateSection,
  onToggleChecklist,
  onAddChecklistItem,
  onRemoveChecklistItem,
}) => {
  const [activeTab, setActiveTab] = useState<'brief' | 'checklist'>('brief');
  const [copied, setCopied] = useState(false);
  const [newTask, setNewTask] = useState('');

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

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onAddChecklistItem(newTask.trim());
    setNewTask('');
  };

  return (
    <section className="card" aria-labelledby="brief-heading">
      <div className="card-header">
        <h2 id="brief-heading" className="card-title">
          <ClipboardCheck size={18} aria-hidden="true" />
          Editable Brief &amp; Checklist
        </h2>
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyBrief}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied!' : 'Copy Brief'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadMarkdown}>
            <Download size={14} aria-hidden="true" />
            Export .md
          </button>
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'brief'}
          className={`tab-btn ${activeTab === 'brief' ? 'active' : ''}`}
          onClick={() => setActiveTab('brief')}
        >
          Project Brief ({sections.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'checklist'}
          className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}
          onClick={() => setActiveTab('checklist')}
        >
          Action Checklist ({checklist.filter((c) => c.completed).length}/{checklist.length})
        </button>
      </div>

      {activeTab === 'brief' ? (
        <div>
          {sections.map((section) => (
            <div key={section.id} className="brief-section">
              <h4>{section.title}</h4>
              <textarea
                className="brief-textarea"
                value={section.content}
                onChange={(e) => onUpdateSection(section.id, e.target.value)}
                aria-label={section.title}
              />
            </div>
          ))}
        </div>
      ) : (
        <div>
          <form onSubmit={handleAddTask} className="answer-row" style={{ marginBottom: '0.75rem' }}>
            <input
              type="text"
              className="text-input"
              placeholder="Add checklist item..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              aria-label="New checklist item"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} aria-hidden="true" />
              Add
            </button>
          </form>

          {checklist.map((item) => (
            <div key={item.id} className={`checklist-item ${item.completed ? 'completed' : ''}`}>
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => onToggleChecklist(item.id)}
                aria-label={item.text}
              />
              <span style={{ flex: 1, fontSize: '0.86rem' }}>{item.text}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onRemoveChecklistItem(item.id)}
                aria-label={`Remove ${item.text}`}
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
