import { ImagePlus, Moon, Sun } from 'lucide-react';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasImage: boolean;
  onNewImage: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  hasImage,
  onNewImage,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4">
        <button
          type="button"
          onClick={hasImage ? onNewImage : undefined}
          className={`flex items-center gap-2.5 text-left ${
            hasImage ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 19L12 4L20 19H15.5L12 12.2L8.5 19H4Z"
                fill="currentColor"
              />
              <circle cx="12" cy="4" r="2.2" fill="currentColor" />
            </svg>
          </span>
          <span className="text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            VetorizArt
          </span>
        </button>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Ações principais">
          {hasImage && (
            <button
              type="button"
              onClick={onNewImage}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <ImagePlus className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>Nova imagem</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <a
            href="https://github.com/CassianoMn/VetorizArt"
            target="_blank"
            rel="noreferrer"
            className="hidden h-9 items-center rounded-lg px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
