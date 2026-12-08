import { useEffect, useRef, useState } from 'react';
import { Maximize2, MoveHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import type { LoadedImageInfo, VectorDocument } from '../engine/types';

export type ViewMode = 'vector' | 'compare' | 'wireframe';
export type CanvasBackdrop = 'checker' | 'light' | 'dark';

interface VectorCanvasProps {
  imageInfo: LoadedImageInfo;
  document: VectorDocument | null;
  svgPreview: string;
  wireframeSvg: string;
  isProcessing: boolean;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  backdrop: CanvasBackdrop;
  onChangeBackdrop: (backdrop: CanvasBackdrop) => void;
}

export function VectorCanvas({
  imageInfo,
  document,
  svgPreview,
  wireframeSvg,
  isProcessing,
  viewMode,
  onChangeViewMode,
  backdrop,
  onChangeBackdrop,
}: VectorCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [splitPercent, setSplitPercent] = useState(50);
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const panOriginRef = useRef({ clientX: 0, clientY: 0, startX: 0, startY: 0 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSplitPercent(50);
  }, [imageInfo.previewUrl]);

  const clampZoom = (next: number) => Math.min(8, Math.max(0.25, next));

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(96, Math.max(4, pct)));
  };

  const backdropClass =
    backdrop === 'checker'
      ? 'canvas-checker'
      : backdrop === 'light'
        ? 'bg-white'
        : 'bg-[#0b0e14]';

  const activeSvg = viewMode === 'wireframe' ? wireframeSvg : svgPreview;

  return (
    <section
      aria-label="Área de visualização do vetor"
      className="flex min-h-[420px] flex-1 flex-col overflow-hidden bg-[var(--bg-app)]"
    >
      {/* Barra superior da area de visualizacao */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
        {/* Modo de visualizacao (controle segmentado) */}
        <div
          role="tablist"
          aria-label="Modo de visualização"
          className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
        >
          {(
            [
              { id: 'vector', label: 'Vetor' },
              { id: 'compare', label: 'Comparar' },
              { id: 'wireframe', label: 'Contorno' },
            ] as const
          ).map((item) => {
            const active = viewMode === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onChangeViewMode(item.id)}
                className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Fundo do palco e zoom */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Fundo do canvas"
            className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
          >
            {(
              [
                { id: 'checker', label: 'Grade' },
                { id: 'light', label: 'Claro' },
                { id: 'dark', label: 'Escuro' },
              ] as const
            ).map((bg) => {
              const active = backdrop === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeBackdrop(bg.id)}
                  className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {bg.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - 0.25))}
              aria-label="Diminuir zoom"
              className="flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-12 text-center text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + 0.25))}
              aria-label="Aumentar zoom"
              className="flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Ajustar visualização"
              title="Ajustar visualização (100%)"
              className="flex h-8 items-center gap-1 border-l border-[var(--border-hairline)] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ajustar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Palco principal */}
      <div
        ref={stageRef}
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.15 : -0.15;
          setZoom((z) => clampZoom(z + delta));
        }}
        onPointerDown={(e) => {
          if (isDraggingSplit) return;
          setIsPanning(true);
          panOriginRef.current = {
            clientX: e.clientX,
            clientY: e.clientY,
            startX: pan.x,
            startY: pan.y,
          };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (isDraggingSplit) {
            updateSplitFromClientX(e.clientX);
            return;
          }
          if (!isPanning) return;
          setPan({
            x: panOriginRef.current.startX + (e.clientX - panOriginRef.current.clientX),
            y: panOriginRef.current.startY + (e.clientY - panOriginRef.current.clientY),
          });
        }}
        onPointerUp={() => {
          setIsPanning(false);
          setIsDraggingSplit(false);
        }}
        onPointerCancel={() => {
          setIsPanning(false);
          setIsDraggingSplit(false);
        }}
        className={`relative flex flex-1 touch-none select-none items-center justify-center overflow-hidden p-6 ${backdropClass} ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Camada transformada com zoom e pan */}
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          className="relative flex max-h-full max-w-full items-center justify-center"
        >
          {viewMode === 'compare' ? (
            <div className="relative flex items-center justify-center">
              {/* Lado direito: Vetor */}
              {activeSvg ? (
                <div
                  className="pointer-events-none max-h-[65vh] max-w-full [&>svg]:h-auto [&>svg]:max-h-[65vh] [&>svg]:w-auto [&>svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: activeSvg }}
                />
              ) : (
                <img
                  src={imageInfo.previewUrl}
                  alt={imageInfo.fileName}
                  className="pointer-events-none max-h-[65vh] w-auto max-w-full opacity-30"
                />
              )}

              {/* Lado esquerdo recortado: Original */}
              <img
                src={imageInfo.previewUrl}
                alt={`Original de ${imageInfo.fileName}`}
                style={{
                  clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                }}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
            </div>
          ) : activeSvg ? (
            <div
              aria-label="Pré-visualização do vetor gerado"
              className="pointer-events-none max-h-[68vh] max-w-full [&>svg]:h-auto [&>svg]:max-h-[68vh] [&>svg]:w-auto [&>svg]:max-w-full"
              dangerouslySetInnerHTML={{ __html: activeSvg }}
            />
          ) : (
            <img
              src={imageInfo.previewUrl}
              alt={imageInfo.fileName}
              className="pointer-events-none max-h-[68vh] w-auto max-w-full opacity-40"
            />
          )}
        </div>

        {/* Divisoria interativa no modo Comparar */}
        {viewMode === 'compare' && (
          <div
            style={{ left: `${splitPercent}%` }}
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-[var(--accent)]"
          >
            <button
              type="button"
              role="slider"
              aria-label="Arrastar divisor entre imagem original e vetor"
              aria-valuemin={4}
              aria-valuemax={96}
              aria-valuenow={Math.round(splitPercent)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setSplitPercent((p) => Math.max(4, p - 4));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setSplitPercent((p) => Math.min(96, p + 4));
                }
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                setIsDraggingSplit(true);
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!isDraggingSplit) return;
                e.stopPropagation();
                updateSplitFromClientX(e.clientX);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setIsDraggingSplit(false);
              }}
              className="pointer-events-auto absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md"
            >
              <MoveHorizontal className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Indicador de processamento discreto */}
        {isProcessing && (
          <div
            role="status"
            aria-live="polite"
            className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] shadow-sm"
          >
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)]" />
            <span>Vetorizando imagem...</span>
          </div>
        )}
      </div>

      {/* Rodape tecnico enxuto */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-medium text-[var(--text-primary)]">
            {imageInfo.fileName}
          </span>
          <span className="tabular-nums">
            {imageInfo.originalWidth} x {imageInfo.originalHeight} px ({imageInfo.formatLabel})
          </span>
        </div>

        {document && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
            <span>{document.stats.totalPaths} caminhos</span>
            <span>{document.stats.visibleColors} cores</span>
            <span>{document.stats.elapsedMs} ms</span>
          </div>
        )}
      </div>
    </section>
  );
}
