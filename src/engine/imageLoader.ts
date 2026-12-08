import type { LoadedImageInfo } from './types';

const SUPPORTED_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'bmp',
  'gif',
  'avif',
  'ico',
  'svg',
]);

function extractExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1) return '';
  return fileName.slice(idx + 1).toLowerCase();
}

export function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx <= 0) return fileName || 'vetor-arte';
  return fileName.slice(0, idx);
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  const ext = extractExtension(file.name);
  return SUPPORTED_EXTENSIONS.has(ext);
}

function getFormatLabel(file: File): string {
  const ext = extractExtension(file.name);
  if (ext) return ext.toUpperCase();
  if (file.type.startsWith('image/')) {
    return file.type.replace('image/', '').replace('+xml', '').toUpperCase();
  }
  return 'IMAGEM';
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          'Não foi possível decodificar esta imagem neste navegador. Tente converter para PNG, JPG ou WebP.',
        ),
      );
    img.src = src;
  });
}

/**
 * Carrega uma imagem local, preserva transparencia e redimensiona para o tamanho
 * maximo de trabalho mantendo a proporcao original.
 */
export async function loadImageForVectorization(
  file: File,
  maxDimension: number,
  previousUrl?: string | null,
): Promise<LoadedImageInfo> {
  if (!isSupportedImageFile(file)) {
    throw new Error(
      'Formato não suportado. Use PNG, JPG, WebP, BMP, GIF, AVIF, ICO ou SVG.',
    );
  }

  if (previousUrl && previousUrl.startsWith('blob:')) {
    URL.revokeObjectURL(previousUrl);
  }

  const previewUrl = URL.createObjectURL(file);

  let originalWidth = 0;
  let originalHeight = 0;
  let drawable: CanvasImageSource;

  try {
    const img = await loadHtmlImage(previewUrl);
    originalWidth = img.naturalWidth || img.width || 512;
    originalHeight = img.naturalHeight || img.height || 512;
    drawable = img;
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }

  const clampedMax = Math.max(240, Math.min(2000, maxDimension));
  const longestSide = Math.max(originalWidth, originalHeight);
  const scale = longestSide > clampedMax ? clampedMax / longestSide : 1;

  const workWidth = Math.max(16, Math.round(originalWidth * scale));
  const workHeight = Math.max(16, Math.round(originalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = workWidth;
  canvas.height = workHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    URL.revokeObjectURL(previewUrl);
    throw new Error('Contexto Canvas 2D indisponível no navegador.');
  }

  ctx.clearRect(0, 0, workWidth, workHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(drawable, 0, 0, workWidth, workHeight);

  const imgData = ctx.getImageData(0, 0, workWidth, workHeight);

  return {
    fileName: file.name || 'imagem-colada.png',
    baseName: stripExtension(file.name || 'imagem-colada'),
    formatLabel: getFormatLabel(file),
    previewUrl,
    originalWidth,
    originalHeight,
    workWidth,
    workHeight,
    imageData: {
      width: workWidth,
      height: workHeight,
      data: imgData.data,
    },
  };
}
