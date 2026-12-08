export type PresetId = 'logo' | 'ilustracao' | 'foto' | 'lineart' | 'silhueta';

export interface VectorizeOptions {
  preset: PresetId;
  /** Numero de cores da paleta (2 a 48) */
  colors: number;
  /** Suavizacao de curvas (ltres / qtres, 0.2 a 4.0) */
  smoothing: number;
  /** Filtro de ruido / caminhos menores que N segmentos (0 a 32) */
  noiseFilter: number;
  /** Desfoque gaussiano previo em pixels (0 a 5) */
  blurRadius: number;
  /** Realcar cantos retos em 90 graus */
  rightAngleEnhance: boolean;
  /** Largura de contorno em px (0 = sem contorno extra) */
  strokeWidth: number;
  /** Remover fundo uniforme a partir das bordas */
  removeBackground: boolean;
  /** Tolerancia de cor na remocao de fundo (5 a 80) */
  bgTolerance: number;
  /** Limiar de binarizacao para Silhueta P&B / Line Art (40 a 220) */
  threshold: number;
  /** Inverter claro/escuro nos modos monocromaticos */
  invert: boolean;
  /** Dimensao maxima de trabalho em pixels (400 a 1600) */
  maxDimension: number;
}

export interface VectorSegment {
  type: 'L' | 'Q';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3?: number;
  y3?: number;
}

export interface VectorSubpath {
  segments: VectorSegment[];
  boundingBox: [number, number, number, number];
}

export interface VectorPath {
  outer: VectorSubpath;
  holes: VectorSubpath[];
  boundingBox: [number, number, number, number];
}

export interface VectorLayer {
  id: string;
  color: string;
  originalColor: string;
  alpha: number;
  visible: boolean;
  paths: VectorPath[];
  areaEstimate: number;
}

export interface VectorDocument {
  width: number;
  height: number;
  layers: VectorLayer[];
  stats: {
    totalPaths: number;
    totalSegments: number;
    visibleColors: number;
    elapsedMs: number;
  };
}

export interface WorkerRequest {
  id: number;
  width: number;
  height: number;
  data: Uint8ClampedArray;
  options: VectorizeOptions;
}

export interface WorkerResponse {
  id: number;
  document?: VectorDocument;
  error?: string;
}

export interface LoadedImageInfo {
  fileName: string;
  baseName: string;
  formatLabel: string;
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  workWidth: number;
  workHeight: number;
  imageData: {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  };
}

export interface RasterBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
