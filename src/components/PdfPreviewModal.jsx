import { useEffect, useState } from 'react';
import { X, Download, ExternalLink, Bookmark, FileText, Loader2 } from 'lucide-react';
import { getBranchLabel, getDownloadUrl, getPdfPreviewUrl } from '../utils/academicUtils';

export default function PdfPreviewModal({ paper, isSaved, onToggleSave, onClose }) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (!paper) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [paper, onClose]);

  if (!paper) return null;

  const previewUrl = getPdfPreviewUrl(paper.url);
  const downloadUrl = getDownloadUrl(
    paper.url,
    `${paper.displaySubject || paper.subject}_${paper.year || 'PDF'}`,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${paper.displaySubject || paper.subject}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-0 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden rounded-none bg-white shadow-2xl sm:h-[90vh] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#14205a] px-4 py-3 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#f0c040]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-bold sm:text-base">
                {paper.displaySubject || paper.subject}
              </h3>
              <p className="truncate text-xs text-slate-300">
                Sem {paper.sem} · {getBranchLabel(paper.effectiveBranch ?? paper.branch)} ·{' '}
                {paper.year ? `Year ${paper.year}` : 'Official Syllabus'}
                {paper.variantLabel ? ` · ${paper.variantLabel}` : ''} · By{' '}
                {paper.uploadedBy || 'Team Project'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(paper.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isSaved
                    ? 'bg-[#c9a227] text-[#14205a]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            )}

            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>

            <a
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
              title="Open raw PDF in new tab"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Tab</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg bg-white/10 p-1.5 text-white transition hover:bg-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Embedded Viewer */}
        <div className="relative flex-1 bg-slate-100">
          {!iframeLoaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-600">
              <Loader2 className="h-7 w-7 animate-spin text-[#1b2a6b]" />
              <span className="text-xs font-medium">Loading PDF preview...</span>
            </div>
          )}
          <iframe
            title={paper.subject || 'PDF Preview'}
            src={previewUrl}
            onLoad={() => setIframeLoaded(true)}
            className="relative z-10 h-full w-full border-0"
          />
          <div className="pointer-events-none absolute right-3 bottom-3 z-20 rounded-lg bg-slate-900/75 px-3 py-1.5 text-[11px] text-white backdrop-blur">
            Preview powered by Google Viewer · If blank, click <strong>New Tab</strong> or{' '}
            <strong>Download</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
