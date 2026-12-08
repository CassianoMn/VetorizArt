import type { RasterBuffer } from './types';

function cloneRaster(buffer: RasterBuffer): RasterBuffer {
  return {
    width: buffer.width,
    height: buffer.height,
    data: new Uint8ClampedArray(buffer.data),
  };
}

function getLuminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calcula a porcentagem de pixels transparentes na borda e na imagem toda.
 * Se a imagem ja vier com fundo transparente significativo, evita remocao agressiva.
 */
function hasMeaningfulTransparency(data: Uint8ClampedArray): boolean {
  const totalPixels = data.length / 4;
  if (totalPixels === 0) return false;
  let transparentCount = 0;
  const step = Math.max(1, Math.floor(totalPixels / 4096));
  let sampled = 0;
  for (let i = 0; i < totalPixels; i += step) {
    sampled += 1;
    if (data[i * 4 + 3] < 200) {
      transparentCount += 1;
    }
  }
  return sampled > 0 && transparentCount / sampled > 0.05;
}

/**
 * Determina a cor dominante nos 4 cantos (amostra 3x3 de cada canto).
 */
function detectBorderBackgroundColor(
  buffer: RasterBuffer,
): [number, number, number] | null {
  const { width, height, data } = buffer;
  if (width < 2 || height < 2) return null;

  const corners: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];

  const samples: Array<[number, number, number]> = [];
  for (const [cx, cy] of corners) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const x = Math.min(width - 1, Math.max(0, cx + dx));
        const y = Math.min(height - 1, Math.max(0, cy + dy));
        const idx = (y * width + x) * 4;
        if (data[idx + 3] >= 200) {
          samples.push([data[idx], data[idx + 1], data[idx + 2]]);
        }
      }
    }
  }

  if (samples.length === 0) return null;

  // Escolhe a amostra que tem mais vizinhos proximos (medoide simples)
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < samples.length; i += 1) {
    let score = 0;
    for (let j = 0; j < samples.length; j += 1) {
      const dr = samples[i][0] - samples[j][0];
      const dg = samples[i][1] - samples[j][1];
      const db = samples[i][2] - samples[j][2];
      if (dr * dr + dg * dg + db * db <= 900) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return samples[bestIdx];
}

/**
 * Remove fundo conectado as bordas por BFS (flood fill), preservando regioes internas
 * isoladas mesmo que tenham cor semelhante ao fundo.
 */
export function floodFillRemoveBackground(
  buffer: RasterBuffer,
  tolerance: number,
): RasterBuffer {
  const out = cloneRaster(buffer);
  const { width, height, data } = out;
  if (width < 2 || height < 2) return out;
  if (hasMeaningfulTransparency(data)) return out;

  const bg = detectBorderBackgroundColor(out);
  if (!bg) return out;

  const [bgR, bgG, bgB] = bg;
  // Distancia maxima no espaco RGB (~0 a 441) escalada pela tolerancia
  const maxDistSq = Math.pow(tolerance * 1.75, 2);
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    const pos = y * width + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (data[idx + 3] < 32) {
      visited[pos] = 1;
      queue[tail++] = pos;
      return;
    }
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    if (dr * dr + dg * dg + db * db <= maxDistSq) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < width; x += 1) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    data[pos * 4 + 3] = 0;

    const x = pos % width;
    const y = (pos - x) / width;

    if (x > 0) tryEnqueue(x - 1, y);
    if (x < width - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < height - 1) tryEnqueue(x, y + 1);
  }

  return out;
}

/**
 * Calcula limiar automatico de Otsu sobre luminancias visiveis.
 */
export function computeOtsuThreshold(luminance: Uint8Array, mask: Uint8Array): number {
  const hist = new Int32Array(256);
  let total = 0;
  for (let i = 0; i < luminance.length; i += 1) {
    if (mask[i]) {
      hist[luminance[i]] += 1;
      total += 1;
    }
  }
  if (total === 0) return 128;

  let sum = 0;
  for (let t = 0; t < 256; t += 1) {
    sum += t * hist[t];
  }

  let sumB = 0;
  let wB = 0;
  let maxBetween = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t += 1) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxBetween) {
      maxBetween = between;
      threshold = t;
    }
  }

  return threshold;
}

/**
 * Binarizacao limpa para o modo Silhueta P&B.
 */
export function preprocessSilhouette(
  buffer: RasterBuffer,
  thresholdOption: number,
  invert: boolean,
  transparentBackground: boolean,
): RasterBuffer {
  const { width, height, data } = buffer;
  const total = width * height;
  const out = new Uint8ClampedArray(data.length);
  const lum = new Uint8Array(total);
  const opaqueMask = new Uint8Array(total);

  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const alpha = data[idx + 3];
    if (alpha < 48) {
      lum[i] = 255;
      opaqueMask[i] = 0;
    } else {
      const a = alpha / 255;
      // Compoe sobre branco para respeitar pixels semitransparentes
      const r = data[idx] * a + 255 * (1 - a);
      const g = data[idx + 1] * a + 255 * (1 - a);
      const b = data[idx + 2] * a + 255 * (1 - a);
      lum[i] = Math.round(getLuminance(r, g, b));
      opaqueMask[i] = 1;
    }
  }

  const effectiveThreshold =
    thresholdOption === 128 ? computeOtsuThreshold(lum, opaqueMask) : thresholdOption;

  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const isTransparentSource = opaqueMask[i] === 0;
    let isForeground = !isTransparentSource && lum[i] <= effectiveThreshold;
    if (invert) {
      isForeground = !isTransparentSource && !isForeground;
    }

    if (isForeground) {
      out[idx] = 17;
      out[idx + 1] = 19;
      out[idx + 2] = 24;
      out[idx + 3] = 255;
    } else if (transparentBackground) {
      out[idx] = 255;
      out[idx + 1] = 255;
      out[idx + 2] = 255;
      out[idx + 3] = 0;
    } else {
      out[idx] = 255;
      out[idx + 1] = 255;
      out[idx + 2] = 255;
      out[idx + 3] = 255;
    }
  }

  return { width, height, data: out };
}

/**
 * Deteccao adaptativa de tracos (integral image / media local) para modo Line Art.
 * Executa em O(W * H) independente do raio da janela.
 */
export function preprocessLineArt(
  buffer: RasterBuffer,
  thresholdOption: number,
  invert: boolean,
  transparentBackground: boolean,
): RasterBuffer {
  const { width, height, data } = buffer;
  const total = width * height;
  const out = new Uint8ClampedArray(data.length);
  const gray = new Float64Array(total);
  const alphaMask = new Uint8Array(total);

  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const alpha = data[idx + 3];
    if (alpha < 48) {
      gray[i] = 255;
      alphaMask[i] = 0;
    } else {
      const a = alpha / 255;
      const r = data[idx] * a + 255 * (1 - a);
      const g = data[idx + 1] * a + 255 * (1 - a);
      const b = data[idx + 2] * a + 255 * (1 - a);
      gray[i] = getLuminance(r, g, b);
      alphaMask[i] = 1;
    }
  }

  // Tabela de soma acumulada (width + 1) x (height + 1)
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      rowSum += gray[y * width + x];
      integral[(y + 1) * stride + (x + 1)] =
        integral[y * stride + (x + 1)] + rowSum;
    }
  }

  const radius = Math.max(4, Math.min(14, Math.round(Math.min(width, height) * 0.015)));
  // thresholdOption 40..220: quanto maior, mais sensivel a tracos finos
  const delta = Math.max(3, 28 - (thresholdOption - 40) * 0.13);
  const darkCutoff = Math.min(245, Math.max(90, thresholdOption + 45));

  for (let y = 0; y < height; y += 1) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const idx = i * 4;

      if (alphaMask[i] === 0) {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = transparentBackground ? 0 : 255;
        continue;
      }

      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0];
      const localMean = sum / area;

      const value = gray[i];
      let isStroke = invert
        ? value > localMean + delta || value > 255 - darkCutoff * 0.25
        : value < localMean - delta || value < Math.max(24, darkCutoff - 115);

      if (isStroke) {
        out[idx] = 17;
        out[idx + 1] = 19;
        out[idx + 2] = 24;
        out[idx + 3] = 255;
      } else if (transparentBackground) {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = 0;
      } else {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = 255;
      }
    }
  }

  return { width, height, data: out };
}

export interface PaletteEntry {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Extrai uma paleta representativa deterministica a partir dos pixels opacos,
 * priorizando diversidade cromatica para nao perder detalhes pequenos (ex: icones/logos).
 */
export function extractRepresentativePalette(
  buffer: RasterBuffer,
  maxColors: number,
): { palette: PaletteEntry[]; hasTransparency: boolean } {
  const { width, height, data } = buffer;
  const totalPixels = width * height;
  const targetColors = Math.max(2, Math.min(48, Math.round(maxColors)));

  // Quantizacao 5-bit por canal (32 x 32 x 32 = 32768 buckets)
  const bins = new Map<
    number,
    { count: number; sumR: number; sumG: number; sumB: number }
  >();

  let opaqueCount = 0;
  let hasTransparency = false;

  // Para imagens muito grandes, amostra em passo regular mantendo precisao
  const step = totalPixels > 250000 ? 2 : 1;

  for (let i = 0; i < totalPixels; i += step) {
    const idx = i * 4;
    const a = data[idx + 3];
    if (a < 128) {
      hasTransparency = true;
      continue;
    }

    opaqueCount += 1;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

    const existing = bins.get(key);
    if (existing) {
      existing.count += 1;
      existing.sumR += r;
      existing.sumG += g;
      existing.sumB += b;
    } else {
      bins.set(key, { count: 1, sumR: r, sumG: g, sumB: b });
    }
  }

  if (opaqueCount === 0) {
    return {
      palette: [
        { r: 255, g: 255, b: 255, a: 0 },
        { r: 17, g: 19, b: 24, a: 255 },
      ],
      hasTransparency: true,
    };
  }

  const minCount = Math.max(2, Math.floor(opaqueCount * 0.0003));
  const candidates = Array.from(bins.values())
    .filter((bin) => bin.count >= minCount)
    .map((bin) => ({
      r: Math.round(bin.sumR / bin.count),
      g: Math.round(bin.sumG / bin.count),
      b: Math.round(bin.sumB / bin.count),
      count: bin.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 256);

  if (candidates.length === 0) {
    const fallback = Array.from(bins.values()).sort((a, b) => b.count - a.count)[0];
    return {
      palette: [
        ...(hasTransparency ? [{ r: 255, g: 255, b: 255, a: 0 }] : []),
        {
          r: Math.round(fallback.sumR / fallback.count),
          g: Math.round(fallback.sumG / fallback.count),
          b: Math.round(fallback.sumB / fallback.count),
          a: 255,
        },
      ],
      hasTransparency,
    };
  }

  const selected: Array<{ r: number; g: number; b: number; count: number }> = [
    candidates[0],
  ];

  // Distancia minima adaptativa: logos querem cores bem separadas, fotos aceitam degradês suaves
  const minDistinctDistSq = targetColors <= 12 ? 36 * 36 : 16 * 16;

  while (selected.length < targetColors && selected.length < candidates.length) {
    let bestCandidate: (typeof candidates)[number] | null = null;
    let bestScore = -1;

    for (const cand of candidates) {
      let minDistSq = Infinity;
      for (const chosen of selected) {
        const dr = cand.r - chosen.r;
        const dg = cand.g - chosen.g;
        const db = cand.b - chosen.b;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq < minDistSq) minDistSq = distSq;
      }

      if (minDistSq < minDistinctDistSq) continue;

      // Equilibra representatividade (count) com novidade cromatica (sqrt(minDistSq))
      const score = Math.pow(cand.count, 0.35) * Math.sqrt(minDistSq);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = cand;
      }
    }

    if (!bestCandidate) break;
    selected.push(bestCandidate);
  }

  const palette: PaletteEntry[] = selected.map((c) => ({
    r: c.r,
    g: c.g,
    b: c.b,
    a: 255,
  }));

  if (hasTransparency) {
    palette.unshift({ r: 255, g: 255, b: 255, a: 0 });
  }

  return { palette, hasTransparency };
}
