import { useEffect, useRef, useState } from 'react';
import { InputPanel } from './components/InputPanel';
import { ResultsDashboard } from './components/ResultsDashboard';
import { SessionHistory } from './components/SessionHistory';
import { SAMPLE_CASE } from './data/sampleData';
import {
  analyzeResumeMatch,
  syncToCareerPulseDatabase,
} from './services/careerPulseService';
import type { PdfExtractionMetadata, SessionAnalysisRecord } from './types';

const SESSION_STORAGE_KEY = 'careerpulse_session_history_v1';

function loadSessionHistory(): SessionAnalysisRecord[] {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SessionAnalysisRecord[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [pdfMetadata, setPdfMetadata] = useState<PdfExtractionMetadata | null>(
    null
  );

  const [history, setHistory] = useState<SessionAnalysisRecord[]>(() =>
    loadSessionHistory()
  );
  const [activeRecordId, setActiveRecordId] = useState<string | null>(() => {
    const initial = loadSessionHistory();
    return initial[0]?.id ?? null;
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const roleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [history]);

  const activeRecord =
    history.find((item) => item.id === activeRecordId) ?? null;

  async function runDatabaseSync(
    recordId: string,
    result: SessionAnalysisRecord['result']
  ) {
    setHistory((prev) =>
      prev.map((item) =>
        item.id === recordId ? { ...item, syncStatus: 'syncing' } : item
      )
    );

    try {
      await syncToCareerPulseDatabase(result);
      setHistory((prev) =>
        prev.map((item) =>
          item.id === recordId ? { ...item, syncStatus: 'synced' } : item
        )
      );
    } catch {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === recordId ? { ...item, syncStatus: 'error' } : item
        )
      );
    }
  }

  async function handleAnalyze() {
    if (!jobDescription.trim() || !resumeText.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const result = await analyzeResumeMatch({
        targetRole: targetRole.trim(),
        jobDescription: jobDescription.trim(),
        resumeText: resumeText.trim(),
      });

      const recordId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const newRecord: SessionAnalysisRecord = {
        id: recordId,
        analyzedAt: new Date().toISOString(),
        sourceLabel: pdfMetadata ? pdfMetadata.fileName : 'Pasted resume text',
        result,
        syncStatus: 'syncing',
      };

      setHistory((prev) => [newRecord, ...prev]);
      setActiveRecordId(recordId);
      setIsAnalyzing(false);

      // Immediately POST the parsed Gemini analysis result to Google Sheets
      try {
        console.log('Sending to Google Sheets...');
        await fetch(
          'https://script.google.com/macros/s/AKfycbxCPm6ToWblaT_CeW1_9OSoScLO4Cp-PSn8Y3aKEpe65CDv-qklsLhwPY5QQZrZdFA/exec',
          {
            method: 'POST',
            mode: 'no-cors',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify(result),
          }
        );
        setHistory((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, syncStatus: 'synced' } : item
          )
        );
      } catch {
        setHistory((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, syncStatus: 'error' } : item
          )
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to analyze resume match. Please try again.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleRetrySync(recordId: string) {
    const target = history.find((item) => item.id === recordId);
    if (!target) return;
    void runDatabaseSync(recordId, target.result);
  }

  function handleResetInputs() {
    setTargetRole('');
    setJobDescription('');
    setResumeText('');
    setPdfMetadata(null);
    setAnalysisError(null);
  }

  function handleNewAnalysis() {
    handleResetInputs();
    setActiveRecordId(null);
    roleInputRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLoadSample() {
    setTargetRole(SAMPLE_CASE.targetRole);
    setJobDescription(SAMPLE_CASE.jobDescription);
    setResumeText(SAMPLE_CASE.resumeText);
    setPdfMetadata(null);
    setAnalysisError(null);
  }

  function handleSelectHistoryRecord(id: string) {
    setActiveRecordId(id);
    setAnalysisError(null);
    const analyzerEl = document.getElementById('analyzer');
    if (analyzerEl && window.innerWidth < 1024) {
      analyzerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleClearHistory() {
    setHistory([]);
    setActiveRecordId(null);
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-indigo-50/40 to-sky-50 text-slate-900">
      {/* Frosted Glass Top Navigation Bar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#analyzer"
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-500 to-teal-500 shadow-sm shadow-indigo-200 flex items-center justify-center shrink-0">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 13H7.8L10.2 6.8L13.8 17.2L16.2 11.4H20.5"
                    stroke="#FFFFFF"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>CareerPulse</span>
            </a>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 rounded-full whitespace-nowrap shrink-0">
              AI Resume &amp; JD Matcher
            </span>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#analyzer"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Analyzer
            </a>
            <a
              href="#history"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Session History
            </a>
            <button
              type="button"
              onClick={handleLoadSample}
              className="hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Load Sample
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleNewAnalysis}
              className="px-4 py-2 text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-xl shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              New Analysis
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main
        id="analyzer"
        className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              AI Resume &amp; Job Match Analyzer
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Benchmark candidate resumes against target job descriptions with
              structured skill gap intelligence.
            </p>
          </div>
        </div>

        {/* Dual-Panel Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5">
            <InputPanel
              targetRole={targetRole}
              onTargetRoleChange={setTargetRole}
              jobDescription={jobDescription}
              onJobDescriptionChange={setJobDescription}
              resumeText={resumeText}
              onResumeTextChange={setResumeText}
              pdfMetadata={pdfMetadata}
              onPdfMetadataChange={setPdfMetadata}
              isAnalyzing={isAnalyzing}
              onAnalyze={() => void handleAnalyze()}
              onReset={handleResetInputs}
              roleInputRef={roleInputRef}
            />
          </div>

          <div className="lg:col-span-7">
            <ResultsDashboard
              record={activeRecord}
              isAnalyzing={isAnalyzing}
              error={analysisError}
              onRetryAnalyze={() => void handleAnalyze()}
              onRetrySync={handleRetrySync}
              onLoadSample={handleLoadSample}
            />
          </div>
        </div>

        {/* Bottom Session History */}
        <SessionHistory
          records={history}
          activeRecordId={activeRecordId}
          onSelectRecord={handleSelectHistoryRecord}
          onClearHistory={handleClearHistory}
        />
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 backdrop-blur-sm mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>CareerPulse · AI Resume &amp; Job Match Analyzer</span>
          <span>Client-side PDF parsing · Automatic database sync</span>
        </div>
      </footer>
    </div>
  );
}
