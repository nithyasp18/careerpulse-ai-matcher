export interface AnalysisResult {
  candidateName: string;
  targetRole: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface SessionAnalysisRecord {
  id: string;
  analyzedAt: string;
  sourceLabel: string;
  result: AnalysisResult;
  syncStatus: SyncStatus;
}

export interface PdfExtractionMetadata {
  fileName: string;
  pageCount: number;
  characterCount: number;
}
