import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent, RefObject } from 'react';
import {
  AlertCircle,
  Briefcase,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PdfExtractionMetadata } from '../types';
import { extractTextFromPdf } from '../utils/pdfParser';

interface InputPanelProps {
  targetRole: string;
  onTargetRoleChange: (value: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  resumeText: string;
  onResumeTextChange: (value: string) => void;
  pdfMetadata: PdfExtractionMetadata | null;
  onPdfMetadataChange: (metadata: PdfExtractionMetadata | null) => void;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onReset: () => void;
  roleInputRef: RefObject<HTMLInputElement | null>;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function InputPanel({
  targetRole,
  onTargetRoleChange,
  jobDescription,
  onJobDescriptionChange,
  resumeText,
  onResumeTextChange,
  pdfMetadata,
  onPdfMetadataChange,
  isAnalyzing,
  onAnalyze,
  onReset,
  roleInputRef,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const hasInputs = Boolean(
    targetRole.trim() || jobDescription.trim() || resumeText.trim() || pdfMetadata
  );
  const canAnalyze =
    Boolean(jobDescription.trim()) &&
    Boolean(resumeText.trim()) &&
    !isAnalyzing &&
    !isParsingPdf;

  async function processPdfFile(file: File) {
    setPdfError(null);
    setIsParsingPdf(true);
    try {
      const { text, metadata } = await extractTextFromPdf(file);
      onResumeTextChange(text);
      onPdfMetadataChange(metadata);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not extract text from this PDF. Please paste your resume text directly.';
      setPdfError(message);
      onPdfMetadataChange(null);
    } finally {
      setIsParsingPdf(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processPdfFile(file);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processPdfFile(file);
    }
  }

  function handleRemovePdf() {
    onPdfMetadataChange(null);
    onResumeTextChange('');
    setPdfError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (canAnalyze) {
      onAnalyze();
    }
  }

  const jdWords = countWords(jobDescription);
  const resumeWords = countWords(resumeText);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200/80 border-t-4 border-t-indigo-500 p-6"
    >
      <div className="pb-5 border-b border-slate-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Role &amp; Resume Inputs
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Paste the job description and upload a PDF resume or text.
            </p>
          </div>
        </div>
        {hasInputs && (
          <button
            type="button"
            onClick={() => {
              setPdfError(null);
              onReset();
            }}
            disabled={isAnalyzing || isParsingPdf}
            className="text-xs font-medium text-slate-500 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="py-5 space-y-5 flex-1">
        {/* Target Job Role */}
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor="target-role-input"
              className="text-sm font-medium text-slate-800"
            >
              Target Job Role
            </label>
            <span className="text-xs text-slate-400">Optional</span>
          </div>
          <input
            ref={roleInputRef}
            id="target-role-input"
            type="text"
            value={targetRole}
            onChange={(e) => onTargetRoleChange(e.target.value)}
            placeholder="e.g., AI/ML Engineer, Software Developer"
            disabled={isAnalyzing}
            className="w-full h-10 px-3.5 text-sm text-slate-900 bg-slate-50/50 border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-colors disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>

        {/* Job Description */}
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor="job-description-input"
              className="text-sm font-medium text-slate-800"
            >
              Job Description (JD)
            </label>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {jdWords.toLocaleString()} {jdWords === 1 ? 'word' : 'words'}
            </span>
          </div>
          <textarea
            id="job-description-input"
            rows={6}
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the full job description, responsibilities, and required skills here..."
            disabled={isAnalyzing}
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 bg-slate-50/50 border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-colors resize-y min-h-[132px] disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>

        {/* Resume Input (PDF Upload + Paste Fallback) */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <label className="text-sm font-medium text-slate-800">
              Candidate Resume
            </label>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {resumeWords.toLocaleString()} {resumeWords === 1 ? 'word' : 'words'}
            </span>
          </div>

          {/* PDF Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-xl border-2 border-dashed transition ${
              isDragging
                ? 'border-indigo-500 bg-indigo-100/60'
                : 'bg-indigo-50/50 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/80'
            }`}
          >
            <input
              ref={fileInputRef}
              id="resume-pdf-upload"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              disabled={isAnalyzing || isParsingPdf}
              className="sr-only"
            />

            {isParsingPdf ? (
              <div className="px-4 py-5 flex items-center justify-center gap-3 text-sm text-indigo-700 font-medium">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                <span>Extracting text from PDF in browser...</span>
              </div>
            ) : pdfMetadata ? (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-indigo-200 flex items-center justify-center shrink-0 shadow-2xs">
                    <FileText className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {pdfMetadata.fileName}
                    </p>
                    <p className="text-xs text-indigo-700/80 font-mono tabular-nums">
                      {pdfMetadata.pageCount}{' '}
                      {pdfMetadata.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {pdfMetadata.characterCount.toLocaleString()} chars extracted
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label
                    htmlFor="resume-pdf-upload"
                    className="px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Replace
                  </label>
                  <button
                    type="button"
                    onClick={handleRemovePdf}
                    disabled={isAnalyzing}
                    aria-label="Remove uploaded PDF"
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="resume-pdf-upload"
                className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-4 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-indigo-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                    <Upload className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-center sm:text-left">
                    <p className="text-sm font-semibold text-indigo-950">
                      Upload Resume PDF
                    </p>
                    <p className="text-xs text-indigo-700/75">
                      Drag and drop or browse · Parsed privately in your browser
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 rounded-lg shadow-2xs whitespace-nowrap shrink-0">
                  Select PDF
                </span>
              </label>
            )}
          </div>

          {pdfError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{pdfError}</span>
            </div>
          )}

          {/* Direct Paste Fallback */}
          <div>
            <label
              htmlFor="resume-text-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Or paste resume text directly
            </label>
            <textarea
              id="resume-text-input"
              rows={7}
              value={resumeText}
              onChange={(e) => {
                onResumeTextChange(e.target.value);
                if (!e.target.value.trim()) {
                  onPdfMetadataChange(null);
                }
              }}
              placeholder="Paste candidate resume content here, or upload a PDF above to auto-fill..."
              disabled={isAnalyzing || isParsingPdf}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 bg-slate-50/50 border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-colors resize-y min-h-[146px] disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
        </div>
      </div>

      {/* Primary Action Footer */}
      <div className="pt-4 border-t border-slate-100">
        <button
          type="submit"
          disabled={!canAnalyze}
          className="w-full h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl shadow-md shadow-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 transition-all disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing Match...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Analyze Match</span>
            </>
          )}
        </button>
        {!canAnalyze && !isAnalyzing && !isParsingPdf && (
          <p className="mt-2.5 text-center text-xs text-slate-500">
            Enter a job description and provide a resume to enable analysis.
          </p>
        )}
      </div>
    </form>
  );
}
