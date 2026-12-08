import ImageTracerModule, {
  type ImageTracerColor,
  type ImageTracerInstance,
  type ImageTracerOptions,
  type ImageTracerSegment,
} from 'imagetracerjs';
import {
  extractRepresentativePalette,
  floodFillRemoveBackground,
  preprocessLineArt,
  preprocessSilhouette,
} from './preprocess';
import type {
  RasterBuffer,
  VectorDocument,
  VectorLayer,
  VectorPath,
  VectorSegment,
  VectorSubpath,
  VectorizeOptions,
} from './types';

function resolveTracer(): ImageTracerInstance {
  const mod = ImageTracerModule as unknown as {
    default?: ImageTracerInstance;
  } & ImageTracerInstance;
  return mod.default ?? mod;
}

function componentToHex(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  return clamped.toString(16).padStart(2, '0');
}

export function rgbToHex(color: Pick<ImageTracerColor, 'r' | 'g' | 'b'>): string {
  return `#${componentToHex(color.r)}${componentToHex(color.g)}${componentToHex(color.b)}`;
}

function normalizeSegment(seg: ImageTracerSegment): VectorSegment {
  if (seg.type === 'Q' && typeof seg.x3 === 'number' && typeof seg.y3 === 'number') {
    return {
      type: 'Q',
      x1: seg.x1,
      y1: seg.y1,
      x2: seg.x2,
      y2: seg.y2,
      x3: seg.x3,
      y3: seg.y3,
    };
  }
  return {
    type: 'L',
    x1: seg.x1,
    y1: seg.y1,
    x2: seg.x2,
    y2: seg.y2,
  };
}

function reverseSegments(segments: ImageTracerSegment[]): VectorSegment[] {
  const reversed: VectorSegment[] = [];
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const seg = segments[i];
    if (seg.type === 'Q' && typeof seg.x3 === 'number' && typeof seg.y3 === 'number') {
      reversed.push({
        type: 'Q',
        x1: seg.x3,
        y1: seg.y3,
        x2: seg.x2,
        y2: seg.y2,
        x3: seg.x1,
        y3: seg.y1,
      });
    } else {
      reversed.push({
        type: 'L',
        x1: seg.x2,
        y1: seg.y2,
        x2: seg.x1,
        y2: seg.y1,
      });
    }
  }
  return reversed;
}

function estimateBoundingBoxArea(box: [number, number, number, number]): number {
  const w = Math.max(0, box[2] - box[0]);
  const h = Math.max(0, box[3] - box[1]);
  return w * h;
}

/**
 * Executa o pipeline completo de pre-processamento + vetorizacao e retorna
 * o modelo vetorial estruturado independente do DOM.
 */
export function traceImageData(
  input: RasterBuffer,
  options: VectorizeOptions,
): VectorDocument {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const tracer = resolveTracer();

  let working: RasterBuffer = {
    width: input.width,
    height: input.height,
    data: new Uint8ClampedArray(input.data),
  };

  let tracerOptions: ImageTracerOptions = {
    ltres: options.smoothing,
    qtres: options.smoothing,
    pathomit: options.noiseFilter,
    rightangleenhance: options.rightAngleEnhance,
    colorsampling: 2,
    numberofcolors: Math.max(2, Math.min(48, Math.round(options.colors))),
    mincolorratio: 0,
    colorquantcycles: 3,
    layering: 0,
    blurradius: Math.max(0, Math.min(5, Math.round(options.blurRadius))),
    blurdelta: 28,
  };

  if (options.preset === 'silhueta') {
    working = preprocessSilhouette(
      working,
      options.threshold,
      options.invert,
      options.removeBackground,
    );
    tracerOptions = {
      ...tracerOptions,
      numberofcolors: 2,
      colorquantcycles: 1,
      blurradius: 0,
      pal: [
        { r: 17, g: 19, b: 24, a: 255 },
        { r: 255, g: 255, b: 255, a: options.removeBackground ? 0 : 255 },
      ],
    };
  } else if (options.preset === 'lineart') {
    working = preprocessLineArt(
      working,
      options.threshold,
      options.invert,
      options.removeBackground,
    );
    tracerOptions = {
      ...tracerOptions,
      numberofcolors: 2,
      colorquantcycles: 1,
      blurradius: 0,
      pal: [
        { r: 17, g: 19, b: 24, a: 255 },
        { r: 255, g: 255, b: 255, a: options.removeBackground ? 0 : 255 },
      ],
    };
  } else {
    if (options.removeBackground) {
      working = floodFillRemoveBackground(working, options.bgTolerance);
    }
    const { palette } = extractRepresentativePalette(working, options.colors);
    tracerOptions = {
      ...tracerOptions,
      pal: palette,
      colorquantcycles: 1,
    };
  }

  const tracedata = tracer.imagedataToTracedata(working, tracerOptions);
  const layers: VectorLayer[] = [];

  let totalPaths = 0;
  let totalSegments = 0;

  for (let lIdx = 0; lIdx < tracedata.layers.length; lIdx += 1) {
    const paletteColor = tracedata.palette[lIdx];
    if (!paletteColor || paletteColor.a < 16) continue;

    const rawPaths = tracedata.layers[lIdx];
    if (!rawPaths || rawPaths.length === 0) continue;

    const layerPaths: VectorPath[] = [];
    let layerArea = 0;

    for (let pIdx = 0; pIdx < rawPaths.length; pIdx += 1) {
      const rawPath = rawPaths[pIdx];
      if (!rawPath || rawPath.isholepath || rawPath.segments.length === 0) continue;

      const outer: VectorSubpath = {
        segments: rawPath.segments.map(normalizeSegment),
        boundingBox: rawPath.boundingbox,
      };
      totalSegments += outer.segments.length;

      const holes: VectorSubpath[] = [];
      if (Array.isArray(rawPath.holechildren)) {
        for (const holeIndex of rawPath.holechildren) {
          const holeRaw = rawPaths[holeIndex];
          if (!holeRaw || holeRaw.segments.length === 0) continue;
          const reversed = reverseSegments(holeRaw.segments);
          holes.push({
            segments: reversed,
            boundingBox: holeRaw.boundingbox,
          });
          totalSegments += reversed.length;
        }
      }

      layerArea += estimateBoundingBoxArea(rawPath.boundingbox);
      layerPaths.push({
        outer,
        holes,
        boundingBox: rawPath.boundingbox,
      });
    }

    if (layerPaths.length === 0) continue;

    const hex = rgbToHex(paletteColor);
    totalPaths += layerPaths.length;
    layers.push({
      id: `layer-${lIdx}`,
      color: hex,
      originalColor: hex,
      alpha: Math.round((paletteColor.a / 255) * 1000) / 1000,
      visible: true,
      paths: layerPaths,
      areaEstimate: layerArea,
    });
  }

  // Camadas com maior area estimada ficam atras para evitar oclusao de detalhes menores
  layers.sort((a, b) => b.areaEstimate - a.areaEstimate);

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    width: tracedata.width,
    height: tracedata.height,
    layers,
    stats: {
      totalPaths,
      totalSegments,
      visibleColors: layers.length,
      elapsedMs: Math.max(1, Math.round(end - start)),
    },
  };
}
