import React from 'react';
import { createPortal } from 'react-dom';
import { X, Download, ExternalLink, FileText } from 'lucide-react';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string;
  downloadFilename: string;
  title: string;
  subtitle: string;
  footerLabel: string;
  downloadLabel?: string;
}

/**
 * Shared accessible PDF preview modal with inline iframe, new-tab link,
 * Escape/backdrop dismissal, and explicit download actions.
 */
export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  isOpen,
  onClose,
  pdfUrl,
  downloadFilename,
  title,
  subtitle,
  footerLabel,
  downloadLabel = 'Download PDF',
}) => {
  useModalAccessibility(isOpen, onClose);

  if (!isOpen || !pdfUrl) return null;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl h-[92vh] bg-neutral-950 border border-neutral-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col font-sans"
      >
        {/* Modal Header */}
        <div className="bg-neutral-900 px-4 sm:px-6 py-3.5 border-b border-neutral-800 flex items-center justify-between gap-3 shrink-0 select-none">
          <div className="flex items-center gap-2.5 font-mono min-w-0">
            <FileText className="w-4 h-4 text-white shrink-0" />
            <div className="min-w-0">
              <span
                id="pdf-viewer-modal-title"
                className="text-xs sm:text-sm text-white font-bold tracking-tight block truncate"
              >
                {title}
              </span>
              <span className="text-[10px] text-neutral-400 font-mono hidden sm:block truncate">
                {subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono shrink-0">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 text-xs flex items-center gap-1.5 transition-colors"
              title="Open PDF in new browser tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Tab</span>
            </a>

            <a
              href={pdfUrl}
              download={downloadFilename}
              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-black font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
              title={`Download ${downloadFilename}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer ml-1"
              title="Close viewer (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal PDF Viewer Body */}
        <div className="flex-1 bg-neutral-900 p-2 sm:p-3 overflow-hidden relative flex flex-col">
          <iframe
            src={`${pdfUrl}#toolbar=1&navpanes=0`}
            className="w-full h-full rounded-xl bg-neutral-950 border border-neutral-800"
            title={title}
          />

          <div className="sm:hidden mt-2 p-2 bg-neutral-950 border border-neutral-800 rounded-lg flex items-center justify-between text-xs font-mono text-neutral-300">
            <span>View or save PDF on mobile:</span>
            <a
              href={pdfUrl}
              download={downloadFilename}
              className="px-2.5 py-1 bg-white text-black font-bold rounded text-[11px]"
            >
              Download PDF
            </a>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-neutral-900 px-4 sm:px-6 py-3 border-t border-neutral-800 flex items-center justify-between gap-2 font-mono text-xs shrink-0">
          <span className="text-[11px] text-neutral-400 truncate">
            {footerLabel}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={pdfUrl}
              download={downloadFilename}
              className="px-4 py-1.5 rounded-lg bg-white text-black font-bold text-xs hover:bg-neutral-200 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadLabel}</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
