import { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Sparkles, AlertTriangle, RotateCcw } from 'lucide-react';
import { analyzeRequest, rebuildFromFindings, validateInput } from './engine/analyze';
import {
  confirmWithClientReply,
  confirmWithRequestSelection,
  editFindingThroughLock,
  relabelFindingThroughLock,
} from './engine/evidenceLock';
import {
  MAX_REQUEST_LENGTH,
  type AnalysisResult,
  type Classification,
  type Finding,
  type FindingCategory,
  type SourceSpan,
} from './engine/types';
import { SAMPLE_REQUESTS } from './data/samples';
import { SourceViewer } from './components/SourceViewer';
import { FindingsPanel } from './components/FindingsPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { BriefAndChecklistPanel } from './components/BriefAndChecklistPanel';
import { SavedBriefsBar } from './components/SavedBriefsBar';
import {
  checkApiHealth,
  fetchBriefById,
  fetchSavedBriefs,
  removeSavedBrief,
  saveNewBrief,
  updateExistingBrief,
  type SavedBriefSummary,
} from './api/briefsApi';

const LOCAL_DB_ENABLED = import.meta.env.VITE_ENABLE_LOCAL_DB === 'true';

export function App() {
  const [requestText, setRequestText] = useState<string>(SAMPLE_REQUESTS[1].text);
  const [result, setResult] = useState<AnalysisResult | null>(() =>
    analyzeRequest(SAMPLE_REQUESTS[1].text)
  );
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [activeSpan, setActiveSpan] = useState<SourceSpan | null>(null);
  const [pendingSelection, setPendingSelection] = useState<SourceSpan | null>(null);

  const [apiOnline, setApiOnline] = useState(false);
  const [savedBriefs, setSavedBriefs] = useState<SavedBriefSummary[]>([]);
  const [activeBriefId, setActiveBriefId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState('Bakery Site Brief');

  const refreshSavedBriefs = async () => {
    if (!LOCAL_DB_ENABLED) return;
    const online = await checkApiHealth();
    setApiOnline(online);
    if (online) {
      const list = await fetchSavedBriefs();
      setSavedBriefs(list);
    }
  };

  useEffect(() => {
    if (!LOCAL_DB_ENABLED) return;
    let active = true;
    checkApiHealth().then(async (online) => {
      if (!active) return;
      setApiOnline(online);
      if (online) {
        const list = await fetchSavedBriefs();
        if (active) setSavedBriefs(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const liveValidation = validateInput(requestText);

  const handleAnalyze = (textOverride?: string) => {
    const targetText = textOverride ?? requestText;
    const next = analyzeRequest(targetText);
    setResult(next);
    setSelectedFindingId(null);
    setActiveSpan(null);
    setPendingSelection(null);
  };

  const handleSelectSample = (text: string) => {
    setRequestText(text);
    setActiveBriefId(null);
    handleAnalyze(text);
  };

  const handleSaveToDb = async () => {
    if (!LOCAL_DB_ENABLED || !result || !result.validation.isValid) return;
    const title = activeTitle.trim() || 'Untitled Brief';
    const saved = activeBriefId
      ? await updateExistingBrief(activeBriefId, title, result)
      : await saveNewBrief(title, result);
    setActiveBriefId(saved.id);
    setActiveTitle(saved.title);
    await refreshSavedBriefs();
  };

  const handleLoadFromDb = async (id: string) => {
    if (!LOCAL_DB_ENABLED) return;
    const record = await fetchBriefById(id);
    setActiveBriefId(record.id);
    setActiveTitle(record.title);
    setRequestText(record.analysis.requestText);
    setResult(record.analysis);
    setSelectedFindingId(null);
    setActiveSpan(null);
    setPendingSelection(null);
  };

  const handleDeleteFromDb = async (id: string) => {
    if (!LOCAL_DB_ENABLED) return;
    await removeSavedBrief(id);
    if (activeBriefId === id) {
      setActiveBriefId(null);
    }
    await refreshSavedBriefs();
  };

  const handleClear = () => {
    setRequestText('');
    setResult(null);
    setSelectedFindingId(null);
    setActiveSpan(null);
    setPendingSelection(null);
    setActiveBriefId(null);
  };

  const handleSelectSpan = (findingId: string, span: SourceSpan | null) => {
    setSelectedFindingId(findingId);
    setActiveSpan(span);
  };

  const handleReclassify = (findingId: string, nextClass: Classification) => {
    if (!result) return;
    const updated = result.findings.map((f) =>
      f.id === findingId ? relabelFindingThroughLock(f, nextClass, result.requestText) : f
    );
    setResult(rebuildFromFindings(result, updated));
  };

  const handleConfirmWithSelection = (findingId: string, span: SourceSpan) => {
    if (!result) return;
    const updated = result.findings.map((f) =>
      f.id === findingId
        ? confirmWithRequestSelection(f, result.requestText, span.startOffset, span.endOffset)
        : f
    );
    setPendingSelection(null);
    setActiveSpan(span);
    setSelectedFindingId(findingId);
    setResult(rebuildFromFindings(result, updated));
  };

  const handleEditFinding = (findingId: string, title: string, detail: string) => {
    if (!result) return;
    const updated = result.findings.map((f) =>
      f.id === findingId ? editFindingThroughLock(f, title, detail) : f
    );
    setResult(rebuildFromFindings(result, updated));
  };

  const handleDeleteFinding = (findingId: string) => {
    if (!result) return;
    const updated = result.findings.filter((f) => f.id !== findingId);
    if (selectedFindingId === findingId) {
      setSelectedFindingId(null);
      setActiveSpan(null);
    }
    setResult(rebuildFromFindings(result, updated));
  };

  const handleAddManualFinding = (
    title: string,
    detail: string,
    category: FindingCategory
  ) => {
    if (!result) return;
    const newFinding: Finding = {
      id: `manual-${Date.now()}`,
      title,
      detail,
      classification: 'unclear',
      category,
      origin: 'added_by_you',
      sourceSpan: null,
      reason: 'Added by you — select supporting words in the request or record a client reply to confirm.',
    };
    setResult(rebuildFromFindings(result, [newFinding, ...result.findings]));
  };

  const handleRecordAnswer = (questionId: string, answerText: string) => {
    if (!result) return;
    const targetQ = result.questions.find((q) => q.id === questionId);
    if (!targetQ) return;

    const updatedQuestions = result.questions.map((q) =>
      q.id === questionId ? { ...q, answered: true, answerText } : q
    );

    const updatedFindings = result.findings.map((f) =>
      f.id === targetQ.linkedFindingId ? confirmWithClientReply(f, answerText) : f
    );

    setResult(rebuildFromFindings(result, updatedFindings, updatedQuestions));
  };

  const handleUpdateSection = (sectionId: string, content: string) => {
    if (!result) return;
    setResult({
      ...result,
      briefSections: result.briefSections.map((s) =>
        s.id === sectionId ? { ...s, content } : s
      ),
    });
  };

  const handleToggleChecklist = (itemId: string) => {
    if (!result) return;
    setResult({
      ...result,
      checklist: result.checklist.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      ),
    });
  };

  const handleAddChecklistItem = (text: string) => {
    if (!result) return;
    setResult({
      ...result,
      checklist: [
        ...result.checklist,
        {
          id: `chk-${Date.now()}`,
          text,
          completed: false,
          origin: 'added_by_you',
        },
      ],
    });
  };

  const handleRemoveChecklistItem = (itemId: string) => {
    if (!result) return;
    setResult({
      ...result,
      checklist: result.checklist.filter((item) => item.id !== itemId),
    });
  };

  const confirmedCount =
    result?.findings.filter((f) => f.classification === 'confirmed').length ?? 0;
  const unclearCount =
    result?.findings.filter((f) => f.classification === 'unclear').length ?? 0;
  const missingCount =
    result?.findings.filter((f) => f.classification === 'missing').length ?? 0;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              BR
            </div>
            <div>
              <h1 className="brand-title">BriefReady</h1>
              <p className="brand-tagline">
                Turn one messy project request into an honest, editable brief.
              </p>
            </div>
          </div>

          <div className="header-badges">
            <span className="privacy-pill" title="All analysis runs locally in your browser">
              <ShieldCheck size={15} aria-hidden="true" />
              100% Browser Analysis • Zero External APIs
            </span>
            <span
              className="evidence-pill"
              title="Confirmed items require word-for-word client request quotes or recorded client replies"
            >
              <Lock size={14} aria-hidden="true" />
              Evidence Lock Active
            </span>
          </div>
        </div>
      </header>

      <main className="main-content">
        {LOCAL_DB_ENABLED && (
          <SavedBriefsBar
            apiOnline={apiOnline}
            savedBriefs={savedBriefs}
            activeBriefId={activeBriefId}
            activeTitle={activeTitle}
            onTitleChange={setActiveTitle}
            onSave={handleSaveToDb}
            onLoad={handleLoadFromDb}
            onDelete={handleDeleteFromDb}
            onRefresh={refreshSavedBriefs}
          />
        )}

        <section className="card" aria-labelledby="input-heading">
          <div className="card-header">
            <h2 id="input-heading" className="card-title">
              <Sparkles size={18} aria-hidden="true" />
              1. Paste Client Project Request
            </h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
              <RotateCcw size={14} aria-hidden="true" />
              Clear
            </button>
          </div>

          <div className="sample-bar">
            <span className="sample-label">Try a sample:</span>
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleSelectSample(sample.text)}
                title={sample.description}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <textarea
            className="request-textarea"
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            maxLength={MAX_REQUEST_LENGTH + 500}
            placeholder="Paste an email, Slack/WhatsApp message, or informal client request in English..."
            aria-label="Client project request input"
          />

          {liveValidation.warnings.length > 0 && (
            <div className="warning-banner" role="status">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{liveValidation.warnings[0]}</span>
            </div>
          )}

          <div className="input-footer">
            <div className="input-meta">
              <span>English only</span>
              <span>•</span>
              <span>{liveValidation.wordCount} words</span>
              <span>•</span>
              <span>
                {liveValidation.charCount.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} chars
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleAnalyze()}
              disabled={!liveValidation.isValid}
            >
              Analyse Request
            </button>
          </div>
        </section>

        {result && result.validation.isValid ? (
          <>
            <section className="stats-strip" aria-label="Analysis summary metrics">
              <div className="stat-card">
                <span className="stat-label">Confirmed</span>
                <span className="stat-value teal">{confirmedCount}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Unclear</span>
                <span className="stat-value amber">{unclearCount}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Missing</span>
                <span className="stat-value rose">{missingCount}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Questions</span>
                <span className="stat-value">{result.questions.length}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Evidence Lock</span>
                <span className="stat-value teal" style={{ fontSize: '0.98rem', paddingTop: '0.25rem' }}>
                  {result.evidenceLock.passed ? 'Verified ✓' : 'Sanitized'} (
                  {result.evidenceLock.clientRequestConfirmed} request /{' '}
                  {result.evidenceLock.clientReplyConfirmed} reply)
                </span>
              </div>
            </section>

            {result.conflicts.length > 0 && (
              <section className="conflict-banner" role="alert" aria-label="Detected conflicts">
                <h3>
                  <AlertTriangle size={17} aria-hidden="true" />
                  Potential Contradictions Detected ({result.conflicts.length})
                </h3>
                <ul className="conflict-list">
                  {result.conflicts.map((c) => (
                    <li key={c.id}>
                      <strong>{c.title}:</strong> {c.description} (&ldquo;{c.quotes[0].quote}&rdquo; vs
                      &ldquo;{c.quotes[1].quote}&rdquo;)
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="workspace-grid">
              <div className="column-stack">
                <SourceViewer
                  requestText={result.requestText}
                  activeSpan={activeSpan}
                  onTextSelection={setPendingSelection}
                />
                <FindingsPanel
                  findings={result.findings}
                  selectedFindingId={selectedFindingId}
                  pendingSelection={pendingSelection}
                  onSelectSpan={handleSelectSpan}
                  onReclassify={handleReclassify}
                  onConfirmWithSelection={handleConfirmWithSelection}
                  onEditFinding={handleEditFinding}
                  onDeleteFinding={handleDeleteFinding}
                  onAddManualFinding={handleAddManualFinding}
                />
              </div>

              <div className="column-stack">
                <QuestionsPanel
                  questions={result.questions}
                  onRecordAnswer={handleRecordAnswer}
                />
                <BriefAndChecklistPanel
                  sections={result.briefSections}
                  checklist={result.checklist}
                  onUpdateSection={handleUpdateSection}
                  onToggleChecklist={handleToggleChecklist}
                  onAddChecklistItem={handleAddChecklistItem}
                  onRemoveChecklistItem={handleRemoveChecklistItem}
                />
              </div>
            </div>
          </>
        ) : (
          <section className="card empty-state">
            <p style={{ margin: 0, fontSize: '0.95rem' }}>
              Paste a client request in English above or select a sample to generate an
              evidence-locked brief.
            </p>
          </section>
        )}
      </main>

      <footer className="app-footer">
        BriefReady • English only • Every confirmed point traces to the client&rsquo;s own words.
        Missing decisions stay visible as questions.
      </footer>
    </div>
  );
}

export default App;
