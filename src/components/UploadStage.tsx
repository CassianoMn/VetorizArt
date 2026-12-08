import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { SAMPLE_ARTS, type SampleArt } from '../engine/samples';
import type { PresetId } from '../engine/types';

interface UploadStageProps {
  onSelectFile: (file: File, preset?: PresetId) => void;
  error: string | null;
}

function SampleThumb({ id }: { id: string }) {
  if (id === 'prisma') {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect width="80" height="80" rx="8" fill="#ffffff" />
        <polygon points="40,14 66,60 14,60" fill="#1e3a8a" />
        <polygon points="40,14 40,60 14,60" fill="#0ea5e9" />
        <polygon points="40,30 66,60 40,60" fill="#f97316" />
        <polygon points="40,36 50,53 30,53" fill="#ffffff" />
        <circle cx="40" cy="26" r="4.2" fill="#facc15" />
      </svg>
    );
  }
  if (id === 'botanica') {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect width="80" height="80" rx="8" fill="#f8fafc" />
        <circle cx="50" cy="28" r="16" fill="#fb923c" />
        <circle cx="31" cy="49" r="18" fill="#fde047" />
        <path d="M22 62 C20 26 56 18 56 18 C58 54 22 62 22 62 Z" fill="#047857" />
        <path d="M22 62 C36 40 56 18 56 18 C20 26 22 62 22 62 Z" fill="#10b981" />
        <path d="M18 66 L52 22" stroke="#ecfdf5" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'montanha') {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect width="80" height="80" rx="8" fill="#ffffff" />
        <circle cx="40" cy="40" r="28" fill="none" stroke="#111827" strokeWidth="2.2" />
        <circle cx="52" cy="26" r="5.5" fill="none" stroke="#111827" strokeWidth="1.8" />
        <polyline
          points="14,52 34,26 45,41 54,32 66,52"
          fill="none"
          stroke="#111827"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M17 58 Q38 54 63 58" fill="none" stroke="#111827" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="h-14 w-14 shrink-0" aria-hidden="true">
      <rect width="80" height="80" rx="8" fill="#ffffff" />
      <ellipse cx="40" cy="51" rx="12" ry="16" fill="#111318" />
      <circle cx="40" cy="29" r="9.5" fill="#111318" />
      <polygon points="31,26 30,15 38,21" fill="#111318" />
      <polygon points="49,26 50,15 42,21" fill="#111318" />
      <path d="M48 62 C65 62 66 43 57 41" fill="none" stroke="#111318" strokeWidth="4.2" strokeLinecap="round" />
      <ellipse cx="36.5" cy="28.5" rx="1.6" ry="2.2" fill="#ffffff" />
      <ellipse cx="43.5" cy="28.5" rx="1.6" ry="2.2" fill="#ffffff" />
    </svg>
  );
}

export function UploadStage({ onSelectFile, error }: UploadStageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);

  const handleSampleClick = async (sample: SampleArt) => {
    setLoadingSampleId(sample.id);
    try {
      const file = await sample.render();
      onSelectFile(file, sample.recommendedPreset);
    } finally {
      setLoadingSampleId(null);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <h1 className="text-[clamp(2rem,4vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--text-primary)]">
          Converta imagens e artes em vetores editáveis
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-[var(--text-secondary)]">
          Envie uma imagem, escolha o estilo ideal e exporte em SVG, PDF, EPS, DXF, PNG ou WebP direto do navegador.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onSelectFile(file);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors sm:py-14 ${
          isDragging
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.bmp,.gif,.avif,.ico,.svg,image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectFile(file);
            e.target.value = '';
          }}
        />

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
          <Upload className="h-6 w-6" />
        </div>

        <p className="text-base font-semibold text-[var(--text-primary)]">
          Arraste sua imagem para cá ou selecione do computador
        </p>

        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Suporta PNG, JPG, WebP, BMP, GIF, AVIF, ICO e SVG. Você também pode colar com Ctrl+V.
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Selecionar imagem
        </button>
      </div>

      <section className="mt-10" aria-labelledby="exemplos-heading">
        <h2
          id="exemplos-heading"
          className="mb-3 text-sm font-semibold text-[var(--text-secondary)]"
        >
          Ou teste agora com uma arte de exemplo
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SAMPLE_ARTS.map((sample) => {
            const loading = loadingSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={loading}
                onClick={() => handleSampleClick(sample)}
                className="flex items-center gap-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
              >
                <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white">
                  <SampleThumb id={sample.id} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {sample.title}
                  </div>
                  <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    {loading ? 'Carregando arte...' : sample.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
