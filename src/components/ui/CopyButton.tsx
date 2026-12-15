import React, { useState, useRef, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { playSuccessChime } from '../../utils/soundEngine';

interface CopyButtonProps {
  value: string;
  label: string;
  className?: string;
}

/** One-click clipboard copy trigger with transient confirmation state. */
export const CopyButton: React.FC<CopyButtonProps> = ({ value, label, className = '' }) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await navigator.clipboard.writeText(value);
      playSuccessChime();
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in insecure contexts; leave button state unchanged.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? 'Copied to clipboard' : `Copy ${label}`}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono border transition-colors cursor-pointer shrink-0 ${
        copied
          ? 'bg-white text-black border-white font-bold'
          : 'bg-neutral-900/35 text-neutral-400 border-neutral-800 hover:text-white hover:border-neutral-600'
      } ${className}`}
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
};
