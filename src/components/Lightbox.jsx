import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, FileText, X } from 'lucide-react';
import { resolveUrl } from '../api';

export function Lightbox({ proofs, index, onClose, onChangeIndex }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onChangeIndex(index - 1);
      if (e.key === 'ArrowRight' && index < proofs.length - 1) onChangeIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, proofs.length, onClose, onChangeIndex]);

  const current = proofs[index];
  if (!current) return null;

  const isPdf = current.mimeType === 'application/pdf' || current.originalName?.toLowerCase().endsWith('.pdf');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{current.originalName}</p>
            <p className="text-xs text-slate-400">
              Proof {index + 1} of {proofs.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={resolveUrl(current.url)}
              download={current.originalName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative flex min-h-[420px] flex-1 items-center justify-center bg-black/50 p-4">
          {isPdf ? (
            <div className="flex flex-col items-center gap-3 text-white">
              <FileText className="h-16 w-16 text-amber-400" />
              <p className="text-sm">{current.originalName}</p>
              <a
                href={resolveUrl(current.url)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Open PDF in New Tab
              </a>
            </div>
          ) : (
            <img
              src={resolveUrl(current.url)}
              alt={current.originalName}
              className="max-h-[72vh] max-w-full rounded-lg object-contain"
            />
          )}

          {index > 0 && (
            <button
              onClick={() => onChangeIndex(index - 1)}
              className="absolute left-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              aria-label="Previous proof"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {index < proofs.length - 1 && (
            <button
              onClick={() => onChangeIndex(index + 1)}
              className="absolute right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              aria-label="Next proof"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
