import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';

interface CodeModalProps {
  open: boolean;
  onClose: () => void;
  svgCode: string;
  jsxCode: string;
  onCopy: (text: string, label: string) => void;
}

export function CodeModal({
  open,
  onClose,
  svgCode,
  jsxCode,
  onCopy,
}: CodeModalProps) {
  const [tab, setTab] = useState<'svg' | 'jsx'>('svg');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeCode = tab === 'svg' ? svgCode : jsxCode;
  const kbSize = (new Blob([activeCode]).size / 1024).toFixed(1);

  const handleCopy = () => {
    onCopy(activeCode, tab === 'svg' ? 'Código SVG copiado' : 'Componente JSX copiado');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <h2
              id="code-modal-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Código gerado
            </h2>
            <div
              role="tablist"
              aria-label="Formato do código"
              className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
            >
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'svg'}
                onClick={() => setTab('svg')}
                className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${
                  tab === 'svg'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                SVG
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'jsx'}
                onClick={() => setTab('jsx')}
                className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${
                  tab === 'jsx'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                React JSX
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] tabular-nums text-[var(--text-secondary)]">
              {kbSize} KB
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal de código"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto bg-[var(--bg-app)] p-5 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
          <code>{activeCode}</code>
        </pre>
      </div>
    </div>
  );
}
