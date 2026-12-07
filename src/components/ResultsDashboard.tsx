import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileSearch,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { SessionAnalysisRecord } from '../types';
import { MatchScoreGauge } from './MatchScoreGauge';

interface ResultsDashboardProps {
  record: SessionAnalysisRecord | null;
  isAnalyzing: boolean;
  error: string | null;
  onRetryAnalyze: () => void;
  onRetrySync: (recordId: string) => void;
  onLoadSample: () => void;
}

function formatTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function ResultsDashboard({
  record,
  isAnalyzing,
  error,
  onRetryAnalyze,
  onRetrySync,
  onLoadSample,
}: ResultsDashboardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopySummary() {
    if (!record) return;
    const { result } = record;
    const text = [
      `Candidate: ${result.candidateName}`,
      `Target Role: ${result.targetRole}`,
      `Match Score: ${result.matchScore}/100`,
      `Matched Skills: ${result.matchedSkills.join(', ') || 'None identified'}`,
      `Missing Skills: ${result.missingSkills.join(', ') || 'None identified'}`,
      `Summary: ${result.summary}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be restricted in some iframe contexts
    }
  }

  if (isAnalyzing) {
    return (
      <section
        aria-busy="true"
        aria-label="Analyzing resume match"
        className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6"
      >
        <div className="pb-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="h-5 w-48 bg-indigo-100/70 rounded-lg animate-pulse" />
            <div className="h-3.5 w-64 bg-slate-100 rounded-lg animate-pulse" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 text-xs font-medium text-indigo-700 border border-indigo-100">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Evaluating match...</span>
          </div>
        </div>

        <div className="pt-5 space-y-4 flex-1">
          <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-5 flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="w-[144px] h-[144px] rounded-full border-[11px] border-indigo-100 bg-white/70 animate-pulse shrink-0" />
            <div className="grid grid-cols-3 gap-4 flex-1">
              <div className="h-16 rounded-xl bg-white/80 border border-indigo-100/80 animate-pulse" />
              <div className="h-16 rounded-xl bg-white/80 border border-indigo-100/80 animate-pulse" />
              <div className="h-16 rounded-xl bg-white/80 border border-indigo-100/80 animate-pulse" />
            </div>
          </div>

          <div className="rounded-xl bg-sky-50/60 border border-sky-100 p-4 space-y-2.5">
            <div className="h-4 w-40 bg-sky-200/70 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-sky-100/90 rounded animate-pulse" />
            <div className="h-3.5 w-5/6 bg-sky-100/90 rounded animate-pulse" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-4 space-y-3">
              <div className="h-4 w-28 bg-emerald-200/70 rounded animate-pulse" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-7 w-20 bg-emerald-100/80 rounded-full animate-pulse"
                  />
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50/60 border border-amber-100 p-4 space-y-3">
              <div className="h-4 w-32 bg-amber-200/70 rounded animate-pulse" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-7 w-22 bg-amber-100/80 rounded-full animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200/80 p-8 items-center justify-center text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-rose-600" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">
          Analysis Could Not Be Completed
        </h2>
        <p className="mt-2 text-sm text-slate-600 max-w-md leading-relaxed">
          {error}
        </p>
        <button
          type="button"
          onClick={onRetryAnalyze}
          className="mt-6 px-4 py-2.5 inline-flex items-center gap-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl shadow-sm shadow-indigo-200 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      </section>
    );
  }

  if (!record) {
    return (
      <section className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200/80 p-8 lg:p-10 items-center justify-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-100 border border-indigo-200/70 flex items-center justify-center mb-5 shadow-2xs">
          <FileSearch className="w-6 h-6 text-indigo-600" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Executive Match Report Ready
        </h2>
        <p className="mt-2.5 text-sm text-slate-600 max-w-md leading-relaxed">
          Paste a job description and upload a PDF resume on the left to generate a
          calibrated match score, skill alignment matrix, and keyword gap briefing.
          Results automatically sync to the CareerPulse Database.
        </p>

        <div className="mt-8 w-full max-w-lg grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 p-3.5">
            <p className="text-xs font-semibold text-indigo-900">Match Score</p>
            <p className="mt-1 text-xs text-indigo-700/80">
              0–100 weighted fit ring
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
            <p className="text-xs font-semibold text-emerald-900">Skill Matrix</p>
            <p className="mt-1 text-xs text-emerald-700/80">
              Matched &amp; missing keywords
            </p>
          </div>
          <div className="rounded-xl bg-sky-50/70 border border-sky-200/70 p-3.5">
            <p className="text-xs font-semibold text-sky-900">AI Briefing</p>
            <p className="mt-1 text-xs text-sky-700/80">
              Actionable tips + auto sync
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLoadSample}
          className="mt-8 px-4 py-2.5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Load Sample Resume &amp; JD</span>
        </button>
      </section>
    );
  }

  const { result, syncStatus, analyzedAt, sourceLabel } = record;
  const totalSkills = result.matchedSkills.length + result.missingSkills.length;
  const coveragePct =
    totalSkills > 0
      ? Math.round((result.matchedSkills.length / totalSkills) * 100)
      : 0;

  return (
    <section
      aria-label="Resume match analysis results"
      className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6"
    >
      {/* Header: Candidate Name, Target Role, Sync Badge */}
      <div className="pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 truncate">
            {result.candidateName}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
            <span className="font-semibold text-indigo-700">
              {result.targetRole}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs text-slate-500">{sourceLabel}</span>
            {analyzedAt && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {formatTime(analyzedAt)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {syncStatus === 'syncing' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full whitespace-nowrap">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              <span>Syncing to Google Sheets...</span>
            </span>
          )}

          {syncStatus === 'synced' && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Synced to Google Sheets</span>
            </span>
          )}

          {syncStatus === 'error' && (
            <button
              type="button"
              onClick={() => onRetrySync(record.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Sync failed · Retry</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy Report</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pastel Bento Dashboard Body */}
      <div className="pt-5 space-y-4 flex-1">
        {/* Match Score Highlight Card (Soft Lavender/Indigo) */}
        <div className="rounded-xl bg-gradient-to-br from-indigo-50/80 via-violet-50/55 to-sky-50/60 border border-indigo-200/75 p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <MatchScoreGauge score={result.matchScore} />

          <div className="grid grid-cols-3 gap-3 flex-1 xl:max-w-xs">
            <div className="rounded-xl bg-white/85 border border-indigo-100/90 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-500">Matched</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                {result.matchedSkills.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/85 border border-indigo-100/90 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-500">Gaps</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                {result.missingSkills.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/85 border border-indigo-100/90 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-500">Coverage</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-indigo-700 tabular-nums">
                {coveragePct}%
              </p>
            </div>
          </div>
        </div>

        {/* AI Summary Box (Soft Sky-Blue Tint with Icon Header) */}
        <div className="bg-sky-50/70 border border-sky-200/80 rounded-xl p-4">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-7 h-7 rounded-lg bg-sky-100 border border-sky-200/80 flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4 text-sky-700" />
            </div>
            <h3 className="text-sm font-semibold text-sky-950">
              AI Executive Summary &amp; Actionable Tips
            </h3>
          </div>
          <p className="text-[15px] leading-relaxed text-slate-700">
            {result.summary}
          </p>
        </div>

        {/* Bento Row: Matched Skills + Missing Skills */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Matched Skills Box (Soft Mint-Emerald Tint) */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-sm font-semibold text-emerald-950">
                  Matched Skills
                </h3>
              </div>
              <span className="text-xs font-mono font-medium text-emerald-700 tabular-nums">
                {result.matchedSkills.length}{' '}
                {result.matchedSkills.length === 1 ? 'skill' : 'skills'}
              </span>
            </div>

            {result.matchedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {result.matchedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-emerald-800/80">
                No direct skill matches were identified between the resume and job description.
              </p>
            )}
          </div>

          {/* Missing Skills / Gaps Box (Soft Warm Peach/Amber Tint) */}
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <h3 className="text-sm font-semibold text-amber-950">
                  Missing Skills &amp; Gaps
                </h3>
              </div>
              <span className="text-xs font-mono font-medium text-amber-800 tabular-nums">
                {result.missingSkills.length}{' '}
                {result.missingSkills.length === 1 ? 'gap' : 'gaps'}
              </span>
            </div>

            {result.missingSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {result.missingSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200 rounded-full"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-emerald-800">
                No critical keyword gaps detected for this role.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
