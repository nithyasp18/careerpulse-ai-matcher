import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import type { SessionAnalysisRecord } from '../types';
import { getScoreTier } from './MatchScoreGauge';

interface SessionHistoryProps {
  records: SessionAnalysisRecord[];
  activeRecordId: string | null;
  onSelectRecord: (id: string) => void;
  onClearHistory: () => void;
}

function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function SessionHistory({
  records,
  activeRecordId,
  onSelectRecord,
  onClearHistory,
}: SessionHistoryProps) {
  const [query, setQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return records;
    return records.filter(
      (item) =>
        item.result.candidateName.toLowerCase().includes(trimmed) ||
        item.result.targetRole.toLowerCase().includes(trimmed)
    );
  }, [records, query]);

  return (
    <section
      id="history"
      aria-label="Session analysis history"
      className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6"
    >
      <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0">
            <History className="w-4 h-4 text-slate-600" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-semibold text-slate-900">
              Session History
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {records.length} {records.length === 1 ? 'analysis' : 'analyses'}
            </span>
          </div>
        </div>

        {records.length > 0 && (
          <div className="flex items-center gap-3">
            {records.length > 1 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter candidate or role..."
                  aria-label="Filter session history"
                  className="h-8 pl-8 pr-3 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-colors w-48 sm:w-56"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setQuery('');
                onClearHistory();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear history</span>
            </button>
          </div>
        )}
      </div>

      {records.length === 0 ? (
        <div className="pt-6 pb-2 text-center">
          <p className="text-sm text-slate-500">
            No analyses recorded in this session yet. Completed evaluations will appear
            here as selectable cards so you can compare candidates effortlessly.
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="pt-6 pb-2 text-center">
          <p className="text-sm text-slate-500">
            No session records match &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="pt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredRecords.map((item) => {
            const isActive = item.id === activeRecordId;
            const tier = getScoreTier(item.result.matchScore);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRecord(item.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`group w-full text-left rounded-xl border p-4 transition-all cursor-pointer flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isActive
                    ? 'bg-indigo-50/55 border-indigo-300 shadow-xs'
                    : 'bg-slate-50/50 border-slate-200/80 hover:bg-white hover:border-indigo-200 hover:shadow-xs'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.result.candidateName}
                    </p>
                    {isActive && (
                      <span className="text-[11px] font-semibold text-indigo-700 whitespace-nowrap shrink-0">
                        · Viewing
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-600 truncate">
                    {item.result.targetRole}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 font-mono tabular-nums">
                    <span className="text-emerald-700">
                      {item.result.matchedSkills.length} matched
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-amber-700">
                      {item.result.missingSkills.length} gaps
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{formatShortTime(item.analyzedAt)}</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 text-xs font-mono font-semibold tabular-nums rounded-full ${tier.badgeClasses}`}
                  >
                    {item.result.matchScore}%
                  </span>
                  <span className="text-[11px] whitespace-nowrap">
                    {item.syncStatus === 'synced' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Synced</span>
                      </span>
                    ) : item.syncStatus === 'syncing' ? (
                      <span className="inline-flex items-center gap-1 text-indigo-600">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Syncing</span>
                      </span>
                    ) : (
                      <span className="text-amber-700 font-medium">Pending</span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
