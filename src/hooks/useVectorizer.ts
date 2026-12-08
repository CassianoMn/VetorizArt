import { useCallback, useEffect, useRef, useState } from 'react';
import { loadImageForVectorization } from '../engine/imageLoader';
import { getPresetOptions } from '../engine/presets';
import type {
  LoadedImageInfo,
  PresetId,
  VectorDocument,
  VectorizeOptions,
  WorkerRequest,
  WorkerResponse,
} from '../engine/types';

function recomputeStats(doc: VectorDocument): VectorDocument['stats'] {
  let totalPaths = 0;
  let totalSegments = 0;
  let visibleColors = 0;

  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    visibleColors += 1;
    totalPaths += layer.paths.length;
    for (const path of layer.paths) {
      totalSegments += path.outer.segments.length;
      for (const hole of path.holes) {
        totalSegments += hole.segments.length;
      }
    }
  }

  return {
    ...doc.stats,
    totalPaths,
    totalSegments,
    visibleColors,
  };
}

export function useVectorizer() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [imageInfo, setImageInfo] = useState<LoadedImageInfo | null>(null);
  const [options, setOptions] = useState<VectorizeOptions>(() => getPresetOptions('logo'));
  const [document, setDocument] = useState<VectorDocument | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const loadedMaxDimRef = useRef<number>(options.maxDimension);

  useEffect(() => {
    const worker = new Worker(
      new URL('../engine/vectorize.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const payload = event.data;
      if (payload.id !== requestIdRef.current) return;

      setIsProcessing(false);
      if (payload.error) {
        setError(payload.error);
        return;
      }
      if (payload.document) {
        setDocument(payload.document);
        setError(null);
      }
    };

    worker.onerror = () => {
      setIsProcessing(false);
      setError('Ocorreu um erro no processamento da imagem. Tente ajustar a resolução.');
    };

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      worker.terminate();
      workerRef.current = null;
      if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const dispatchTrace = useCallback(
    (img: LoadedImageInfo, traceOptions: VectorizeOptions) => {
      const worker = workerRef.current;
      if (!worker) return;

      const nextId = requestIdRef.current + 1;
      requestIdRef.current = nextId;
      setIsProcessing(true);
      setError(null);

      const message: WorkerRequest = {
        id: nextId,
        width: img.imageData.width,
        height: img.imageData.height,
        data: img.imageData.data,
        options: traceOptions,
      };
      worker.postMessage(message);
    },
    [],
  );

  const loadFile = useCallback(
    async (file: File, presetOverride?: PresetId) => {
      const nextOptions = presetOverride
        ? getPresetOptions(presetOverride)
        : options;

      if (presetOverride) {
        setOptions(nextOptions);
      }

      setIsProcessing(true);
      setError(null);

      try {
        const loaded = await loadImageForVectorization(
          file,
          nextOptions.maxDimension,
          previewUrlRef.current,
        );
        previewUrlRef.current = loaded.previewUrl;
        loadedMaxDimRef.current = nextOptions.maxDimension;
        setSourceFile(file);
        setImageInfo(loaded);
        dispatchTrace(loaded, nextOptions);
      } catch (err) {
        setIsProcessing(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar a imagem selecionada.',
        );
      }
    },
    [dispatchTrace, options],
  );

  const selectPreset = useCallback(
    async (presetId: PresetId) => {
      const nextOptions = getPresetOptions(presetId);
      setOptions(nextOptions);

      if (!sourceFile || !imageInfo) return;

      if (nextOptions.maxDimension !== loadedMaxDimRef.current) {
        try {
          const reloaded = await loadImageForVectorization(
            sourceFile,
            nextOptions.maxDimension,
            previewUrlRef.current,
          );
          previewUrlRef.current = reloaded.previewUrl;
          loadedMaxDimRef.current = nextOptions.maxDimension;
          setImageInfo(reloaded);
          dispatchTrace(reloaded, nextOptions);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : 'Erro ao reprocessar a imagem.',
          );
        }
      } else {
        dispatchTrace(imageInfo, nextOptions);
      }
    },
    [dispatchTrace, imageInfo, sourceFile],
  );

  const updateOptions = useCallback(
    (patch: Partial<VectorizeOptions>) => {
      setOptions((prev) => {
        const next = { ...prev, ...patch };

        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = window.setTimeout(async () => {
          if (!sourceFile || !imageInfo) return;
          if (next.maxDimension !== loadedMaxDimRef.current) {
            try {
              const reloaded = await loadImageForVectorization(
                sourceFile,
                next.maxDimension,
                previewUrlRef.current,
              );
              previewUrlRef.current = reloaded.previewUrl;
              loadedMaxDimRef.current = next.maxDimension;
              setImageInfo(reloaded);
              dispatchTrace(reloaded, next);
            } catch (err) {
              setError(
                err instanceof Error ? err.message : 'Erro ao redimensionar imagem.',
              );
            }
          } else {
            dispatchTrace(imageInfo, next);
          }
        }, 180);

        return next;
      });
    },
    [dispatchTrace, imageInfo, sourceFile],
  );

  const recolorLayer = useCallback((layerId: string, newColor: string) => {
    setDocument((prev) => {
      if (!prev) return prev;
      const layers = prev.layers.map((layer) =>
        layer.id === layerId ? { ...layer, color: newColor } : layer,
      );
      return { ...prev, layers };
    });
  }, []);

  const toggleLayerVisibility = useCallback((layerId: string) => {
    setDocument((prev) => {
      if (!prev) return prev;
      const layers = prev.layers.map((layer) =>
        layer.id === layerId ? { ...layer, visible: !layer.visible } : layer,
      );
      const nextDoc: VectorDocument = { ...prev, layers };
      return {
        ...nextDoc,
        stats: recomputeStats(nextDoc),
      };
    });
  }, []);

  const resetStudio = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    requestIdRef.current += 1;
    if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = null;
    setSourceFile(null);
    setImageInfo(null);
    setDocument(null);
    setIsProcessing(false);
    setError(null);
  }, []);

  return {
    imageInfo,
    options,
    document,
    isProcessing,
    error,
    loadFile,
    selectPreset,
    updateOptions,
    recolorLayer,
    toggleLayerVisibility,
    resetStudio,
  };
}
