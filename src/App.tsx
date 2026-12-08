import { useCallback, useEffect, useMemo, useState } from 'react';
import { CodeModal } from './components/CodeModal';
import { ControlSidebar, type ExportFormat } from './components/ControlSidebar';
import { Header } from './components/Header';
import { UploadStage } from './components/UploadStage';
import {
  VectorCanvas,
  type CanvasBackdrop,
  type ViewMode,
} from './components/VectorCanvas';
import { copyTextToClipboard, downloadBlob } from './engine/exporters/download';
import { buildDxfString } from './engine/exporters/dxf';
import { buildEpsString } from './engine/exporters/eps';
import { buildPdfBytes } from './engine/exporters/pdf';
import { exportRasterBlob } from './engine/exporters/raster';
import { buildJsxString, buildSvgString } from './engine/exporters/svg';
import { useVectorizer } from './hooks/useVectorizer';

function toComponentName(baseName: string): string {
  const words = baseName
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'VetorArte';
  const pascal = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return /^[A-Za-z]/.test(pascal) ? pascal : `Vetor${pascal}`;
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });
  const [viewMode, setViewMode] = useState<ViewMode>('vector');
  const [backdrop, setBackdrop] = useState<CanvasBackdrop>('checker');
  const [rasterScale, setRasterScale] = useState<1 | 2 | 4>(2);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const {
    imageInfo,
    options,
    document: vectorDoc,
    isProcessing,
    error,
    loadFile,
    selectPreset,
    updateOptions,
    recolorLayer,
    toggleLayerVisibility,
    resetStudio,
  } = useVectorizer();

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('vetorizart-theme', next);
      } catch {
        // Ignora indisponibilidade de storage
      }
      return next;
    });
  }, []);

  // Suporte global a colar imagem com Ctrl+V
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            loadFile(blob);
            showToast('Imagem colada da área de transferência');
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadFile, showToast]);

  const svgPreview = useMemo(() => {
    if (!vectorDoc) return '';
    return buildSvgString(vectorDoc, {
      wireframe: false,
      minify: false,
      strokeWidth: options.strokeWidth,
    });
  }, [vectorDoc, options.strokeWidth]);

  const wireframeSvg = useMemo(() => {
    if (!vectorDoc) return '';
    return buildSvgString(vectorDoc, {
      wireframe: true,
      wireframeColor: backdrop === 'dark' ? '#60a5fa' : '#1d4ed8',
      minify: false,
      strokeWidth: 0,
    });
  }, [vectorDoc, backdrop]);

  const jsxCode = useMemo(() => {
    if (!vectorDoc) return '';
    const compName = imageInfo ? toComponentName(imageInfo.baseName) : 'VetorArte';
    return buildJsxString(vectorDoc, compName, options.strokeWidth);
  }, [vectorDoc, imageInfo, options.strokeWidth]);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (!vectorDoc || !imageInfo) return;
      const base = imageInfo.baseName || 'vetorizart';

      try {
        if (format === 'svg') {
          const svg = buildSvgString(vectorDoc, {
            minify: true,
            strokeWidth: options.strokeWidth,
          });
          downloadBlob(
            new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
            `${base}.svg`,
          );
          showToast('Arquivo SVG baixado');
          return;
        }

        if (format === 'pdf') {
          const pdfBytes = buildPdfBytes(vectorDoc, options.strokeWidth);
          const buffer = pdfBytes.buffer.slice(
            pdfBytes.byteOffset,
            pdfBytes.byteOffset + pdfBytes.byteLength,
          ) as ArrayBuffer;
          downloadBlob(
            new Blob([buffer], { type: 'application/pdf' }),
            `${base}.pdf`,
          );
          showToast('Arquivo PDF vetorial baixado');
          return;
        }

        if (format === 'eps') {
          const eps = buildEpsString(vectorDoc);
          downloadBlob(
            new Blob([eps], { type: 'application/postscript' }),
            `${base}.eps`,
          );
          showToast('Arquivo EPS baixado');
          return;
        }

        if (format === 'dxf') {
          const dxf = buildDxfString(vectorDoc);
          downloadBlob(
            new Blob([dxf], { type: 'application/dxf' }),
            `${base}.dxf`,
          );
          showToast('Arquivo DXF baixado');
          return;
        }

        if (format === 'png' || format === 'webp') {
          const mimeType = format === 'png' ? 'image/png' : 'image/webp';
          const blob = await exportRasterBlob(
            svgPreview,
            vectorDoc.width,
            vectorDoc.height,
            mimeType,
            rasterScale,
          );
          downloadBlob(blob, `${base}-${rasterScale}x.${format}`);
          showToast(`Imagem ${format.toUpperCase()} (${rasterScale}x) baixada`);
        }
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Erro ao exportar o arquivo selecionado.',
        );
      }
    },
    [imageInfo, options.strokeWidth, rasterScale, showToast, svgPreview, vectorDoc],
  );

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await copyTextToClipboard(text);
        showToast(label);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Erro ao copiar para área de transferência.',
        );
      }
    },
    [showToast],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        hasImage={Boolean(imageInfo)}
        onNewImage={resetStudio}
      />

      {!imageInfo ? (
        <UploadStage onSelectFile={loadFile} error={error} />
      ) : (
        <main
          className="flex flex-1 flex-col md:h-[calc(100vh-3.5rem)] md:flex-row md:overflow-hidden"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) loadFile(file);
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col">
            {error && (
              <div
                role="alert"
                className="border-b border-red-300 bg-red-50 px-4 py-2.5 text-[13px] text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </div>
            )}
            <VectorCanvas
              imageInfo={imageInfo}
              document={vectorDoc}
              svgPreview={svgPreview}
              wireframeSvg={wireframeSvg}
              isProcessing={isProcessing}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              backdrop={backdrop}
              onChangeBackdrop={setBackdrop}
            />
          </div>

          <ControlSidebar
            options={options}
            document={vectorDoc}
            isProcessing={isProcessing}
            rasterScale={rasterScale}
            onChangeRasterScale={setRasterScale}
            onSelectPreset={selectPreset}
            onUpdateOptions={updateOptions}
            onRecolorLayer={recolorLayer}
            onToggleLayer={toggleLayerVisibility}
            onExport={handleExport}
            onCopySvg={() => handleCopy(svgPreview, 'Código SVG copiado')}
            onCopyJsx={() => handleCopy(jsxCode, 'Componente JSX copiado')}
            onOpenCode={() => setCodeModalOpen(true)}
          />
        </main>
      )}

      <CodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        svgCode={svgPreview}
        jsxCode={jsxCode}
        onCopy={handleCopy}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 rounded-xl border border-[var(--border-hairline)] bg-[var(--text-primary)] px-4 py-2.5 text-[13px] font-medium text-[var(--bg-surface)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
