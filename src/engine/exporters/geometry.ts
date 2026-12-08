export function roundNum(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatNum(value: number, decimals = 2): string {
  return String(roundNum(value, decimals));
}

/**
 * Converte Bezier quadratica (P0, P1, P2) em Bezier cubica exata (C1, C2, P2).
 */
export function quadToCubic(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): [number, number, number, number, number, number] {
  const cx1 = x0 + (2 / 3) * (x1 - x0);
  const cy1 = y0 + (2 / 3) * (y1 - y0);
  const cx2 = x2 + (2 / 3) * (x1 - x2);
  const cy2 = y2 + (2 / 3) * (y1 - y2);
  return [cx1, cy1, cx2, cy2, x2, y2];
}

/**
 * Amostra pontos intermediarios de uma Bezier quadratica para formatos poligonais (DXF).
 */
export function sampleQuadBezier(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 6,
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
    const y = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
    points.push([x, y]);
  }
  return points;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return [0, 0, 0];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ];
}

const ACI_PALETTE: Array<{ code: number; rgb: [number, number, number] }> = [
  { code: 1, rgb: [255, 0, 0] },
  { code: 2, rgb: [255, 255, 0] },
  { code: 3, rgb: [0, 255, 0] },
  { code: 4, rgb: [0, 255, 255] },
  { code: 5, rgb: [0, 0, 255] },
  { code: 6, rgb: [255, 0, 255] },
  { code: 7, rgb: [255, 255, 255] },
  { code: 8, rgb: [128, 128, 128] },
  { code: 30, rgb: [255, 127, 0] },
];

export function hexToAciColor(hex: string): number {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return 7;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);

  if (r < 45 && g < 45 && b < 45) return 7;

  let bestCode = 7;
  let bestDist = Infinity;
  for (const entry of ACI_PALETTE) {
    const dr = r - entry.rgb[0];
    const dg = g - entry.rgb[1];
    const db = b - entry.rgb[2];
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestCode = entry.code;
    }
  }
  return bestCode;
}
