import { useEffect, useState } from 'react';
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
import { BriefPanel, ChecklistPanel } from './components/BriefAndChecklistPanel';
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

type WorkspaceTab = 'findings' | 'questions' | 'brief' | 'checklist';

export function App() {
  const [requestText, setRequestText] = useState<string>(SAMPLE_REQUESTS[1].text);
  const [result, setResult] = useState<AnalysisResult | null>(() =>
    analyzeRequest(SAMPLE_REQUESTS[1].text)
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('findings');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [activeSpan, setActiveSpan] = useState<SourceSpan | null>(null);
  const [pendingSelection, setPendingSelection] = useState<SourceSpan | null>(null);
  const [bypassDomainWarning, setBypassDomainWarning] = useState(false);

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
  const needsDomainConfirm =
    liveValidation.isValid && !liveValidation.looksLikeProjectRequest && !bypassDomainWarning;

  const handleAnalyze = (textOverride?: string, force = false) => {
    const targetText = textOverride ?? requestText;
    const check = validateInput(targetText);
    if (!check.isValid) return;
    if (!force && !check.looksLikeProjectRequest) {
      setBypassDomainWarning(false);
      return;
    }
    const next = analyzeRequest(targetText);
    setResult(next);
    setActiveTab('findings');
    setSelectedFindingId(null);
    setActiveSpan(null);
    setPendingSelection(null);
  };

  const handleSelectSample = (sampleId: string) => {
    const found = SAMPLE_REQUESTS.find((s) => s.id === sampleId);
    if (!found) return;
    setRequestText(found.text);
    setActiveBriefId(null);
    setBypassDomainWarning(true);
    handleAnalyze(found.text, true);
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
    setActiveTab('findings');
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
    setBypassDomainWarning(false);
  };

  const handleEditRequest = () => {
    setResult(null);
    setSelectedFindingId(null);
    setActiveSpan(null);
    setPendingSelection(null);
    setBypassDomainWarning(true);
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

  const handleAnswerMissing = (findingId: string, answerText: string) => {
    if (!result) return;
    const updatedFindings = result.findings.map((f) =>
      f.id === findingId ? confirmWithClientReply(f, answerText) : f
    );
    const updatedQuestions = result.questions.map((q) =>
      q.linkedFindingId === findingId ? { ...q, answered: true, answerText } : q
    );
    setResult(rebuildFromFindings(result, updatedFindings, updatedQuestions));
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

  const isReviewMode = Boolean(result && result.validation.isValid);
  const confirmedCount =
    result?.findings.filter((f) => f.classification === 'confirmed').length ?? 0;
  const unclearCount =
    result?.findings.filter((f) => f.classification === 'unclear').length ?? 0;
  const missingCount =
    result?.findings.filter((f) => f.classification === 'missing').length ?? 0;
  const totalBar = Math.max(1, confirmedCount + unclearCount + missingCount);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <h1 className="brand-logo">BriefReady</h1>
            <p className="brand-desc">
              Turn one messy project request into an honest, editable brief.
            </p>
          </div>

          <div className="topbar-actions">
            <button type="button" className="btn btn-outlined btn-sm" onClick={handleClear}>
              Clear
            </button>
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
            canSave={isReviewMode}
            onTitleChange={setActiveTitle}
            onSave={handleSaveToDb}
            onLoad={handleLoadFromDb}
            onDelete={handleDeleteFromDb}
            onRefresh={refreshSavedBriefs}
          />
        )}

        {!isReviewMode ? (
          <section className="start-layout" aria-labelledby="input-heading">
            <div>
              <h2 id="input-heading" className="page-title">
                Mark up a client request before you estimate or build.
              </h2>
              <div className="start-box">
                <textarea
                  id="request-input"
                  className="request-textarea"
                  value={requestText}
                  onChange={(e) => {
                    setRequestText(e.target.value);
                    setBypassDomainWarning(false);
                  }}
                  maxLength={MAX_REQUEST_LENGTH + 500}
                  placeholder="Paste an email, chat message, or project notes in English..."
                  aria-label="Client project request input"
                />

                <div className="start-samples">
                  <span className="meta-text">Try a sample:</span>
                  <button
                    type="button"
                    className="btn btn-outlined btn-sm"
                    onClick={() => handleSelectSample('bakery')}
                  >
                    Bakery site
                  </button>
                  <button
                    type="button"
                    className="btn btn-outlined btn-sm"
                    onClick={() => handleSelectSample('minimal')}
                  >
                    Minimal request
                  </button>
                </div>

                {needsDomainConfirm && (
                  <div className="notice-bar" role="status">
                    <span>
                      This does not look like a digital project request (website, app, or design
                      brief).
                    </span>
                    <button
                      type="button"
                      className="btn btn-outlined btn-sm"
                      onClick={() => {
                        setBypassDomainWarning(true);
                        handleAnalyze(requestText, true);
                      }}
                    >
                      Analyse anyway
                    </button>
                  </div>
                )}

                <div className="start-footer">
                  <span className="meta-text">
                    English only • Runs in your browser • {liveValidation.charCount.toLocaleString()}{' '}
                    / {MAX_REQUEST_LENGTH.toLocaleString()} characters
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAnalyze(requestText, bypassDomainWarning)}
                    disabled={!liveValidation.isValid || needsDomainConfirm}
                  >
                    Analyse request
                  </button>
                </div>
              </div>
            </div>

            <aside className="worked-example" aria-label="Worked example">
              <h3 className="section-title">How markup works</h3>
              <p className="meta-text">
                Every confirmed item keeps its exact quote. Vague phrases and gaps become questions.
              </p>
              <div className="worked-quote">
                Build a <span className="inline-hl hl-unclear">modern</span>{' '}
                <span className="inline-hl hl-confirmed">website</span>{' '}
                <span className="inline-hl hl-unclear">quickly</span>.
              </div>
              <ul className="worked-list">
                <li>
                  <strong>Confirmed:</strong> Website / Web application (&ldquo;website&rdquo;)
                </li>
                <li>
                  <strong>Unclear:</strong> &ldquo;modern&rdquo; (which examples show the look you
                  mean?)
                </li>
                <li>
                  <strong>Unclear:</strong> &ldquo;quickly&rdquo; (by what date must it be live?)
                </li>
                <li>
                  <strong>Not in request:</strong> Pages, content, definition of done
                </li>
              </ul>
            </aside>
          </section>
        ) : (
          result && (
            <>
              <div className="summary-header">
                <p className="summary-line">
                  <strong>{confirmedCount} confirmed</strong> ·{' '}
                  <strong>{unclearCount} unclear</strong> ·{' '}
                  <strong>{missingCount} open decisions</strong>
                </p>
                <div className="proportional-bar" aria-hidden="true">
                  <div
                    className="bar-confirmed"
                    style={{ width: `${(confirmedCount / totalBar) * 100}%` }}
                  />
                  <div
                    className="bar-unclear"
                    style={{ width: `${(unclearCount / totalBar) * 100}%` }}
                  />
                  <div
                    className="bar-missing"
                    style={{ width: `${(missingCount / totalBar) * 100}%` }}
                  />
                </div>
              </div>

              {result.conflicts.length > 0 && (
                <section className="notice-bar" role="alert" aria-label="Detected conflicts" style={{ marginBottom: '16px', marginTop: 0 }}>
                  <span>
                    <strong>Potential contradictions ({result.conflicts.length}):</strong>{' '}
                    {result.conflicts
                      .map(
                        (c) =>
                          `${c.title} ("${c.quotes[0].quote}" vs "${c.quotes[1].quote}")`
                      )
                      .join(' • ')}
                  </span>
                </section>
              )}

              <div className="workspace-grid">
                <SourceViewer
                  requestText={result.requestText}
                  findings={result.findings}
                  selectedFindingId={selectedFindingId}
                  activeSpan={activeSpan}
                  onSelectFinding={handleSelectSpan}
                  onTextSelection={setPendingSelection}
                  onEditRequest={handleEditRequest}
                />

                <section className="review-pane" aria-label="Brief review workspace">
                  <div className="workspace-tabs" role="tablist" aria-label="Review sections">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'findings'}
                      className={`tab-btn ${activeTab === 'findings' ? 'active' : ''}`}
                      onClick={() => setActiveTab('findings')}
                    >
                      Findings ({result.findings.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'questions'}
                      className={`tab-btn ${activeTab === 'questions' ? 'active' : ''}`}
                      onClick={() => setActiveTab('questions')}
                    >
                      Questions ({result.questions.filter((q) => !q.answered).length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'brief'}
                      className={`tab-btn ${activeTab === 'brief' ? 'active' : ''}`}
                      onClick={() => setActiveTab('brief')}
                    >
                      Brief ({result.briefSections.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'checklist'}
                      className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}
                      onClick={() => setActiveTab('checklist')}
                    >
                      Checklist ({result.checklist.filter((c) => c.completed).length}/
                      {result.checklist.length})
                    </button>
                  </div>

                  {activeTab === 'findings' && (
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
                      onAnswerMissing={handleAnswerMissing}
                    />
                  )}

                  {activeTab === 'questions' && (
                    <QuestionsPanel
                      questions={result.questions}
                      onRecordAnswer={handleRecordAnswer}
                    />
                  )}

                  {activeTab === 'brief' && (
                    <BriefPanel
                      sections={result.briefSections}
                      checklist={result.checklist}
                      onUpdateSection={handleUpdateSection}
                    />
                  )}

                  {activeTab === 'checklist' && (
                    <ChecklistPanel
                      checklist={result.checklist}
                      onToggleChecklist={handleToggleChecklist}
                      onAddChecklistItem={handleAddChecklistItem}
                      onRemoveChecklistItem={handleRemoveChecklistItem}
                    />
                  )}
                </section>
              </div>
            </>
          )
        )}
      </main>

      <footer className="app-footer">
        BriefReady • English only • Analysis runs locally in your browser. Confirmed items trace to
        the client&rsquo;s own words.
      </footer>
    </div>
  );
}

export default App;
