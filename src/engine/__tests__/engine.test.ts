import { describe, expect, it } from 'vitest';
import { buildDxfString } from '../exporters/dxf';
import { buildEpsString } from '../exporters/eps';
import { quadToCubic } from '../exporters/geometry';
import { buildPdfBytes } from '../exporters/pdf';
import { buildJsxString, buildSvgString } from '../exporters/svg';
import {
  extractRepresentativePalette,
  floodFillRemoveBackground,
} from '../preprocess';
import { getPresetOptions, PRESET_LIST } from '../presets';
import { traceImageData } from '../tracer';
import type { RasterBuffer } from '../types';

/**
 * Gera um buffer RGBA sintetico 64x64 com fundo branco, um anel azul externo e um furo branco interno,
 * alem de um quadrado coral ao lado.
 */
function createSyntheticArtwork(width = 64, height = 64): RasterBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      // Fundo branco por padrao
      let r = 255;
      let g = 255;
      let b = 255;

      const dx = x - 24;
      const dy = y - 32;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 18 && dist >= 7) {
        // Anel azul com furo branco central
        r = 29;
        g = 78;
        b = 216;
      } else if (x >= 44 && x <= 58 && y >= 18 && y <= 46) {
        // Bloco coral
        r = 234;
        g = 88;
        b = 12;
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  return { width, height, data };
}

describe('Pre-processamento e motor de vetorizacao', () => {
  it('remove apenas fundo conectado as bordas e preserva furo branco interno', () => {
    const img = createSyntheticArtwork();
    const cleaned = floodFillRemoveBackground(img, 20);

    // Canto (0,0) deve ficar transparente
    expect(cleaned.data[3]).toBe(0);

    // Centro do anel (24, 32) tambem e branco, mas isolado pelo anel azul: deve permanecer opaco
    const centerIdx = (32 * img.width + 24) * 4;
    expect(cleaned.data[centerIdx + 3]).toBe(255);

    // Pixel do anel azul (24, 18) permanece opaco
    const ringIdx = (18 * img.width + 24) * 4;
    expect(cleaned.data[ringIdx + 3]).toBe(255);
  });

  it('preserva cores contrastantes menores e adiciona entrada transparente quando ha transparencia', () => {
    const img = createSyntheticArtwork();
    // Adiciona pequeno detalhe amarelo brilhante (6x6 pixels)
    for (let y = 4; y < 10; y += 1) {
      for (let x = 4; x < 10; x += 1) {
        const idx = (y * img.width + x) * 4;
        img.data[idx] = 250;
        img.data[idx + 1] = 204;
        img.data[idx + 2] = 21;
      }
    }

    const cleaned = floodFillRemoveBackground(img, 20);
    const { palette, hasTransparency } = extractRepresentativePalette(cleaned, 6);

    expect(hasTransparency).toBe(true);
    expect(palette[0].a).toBe(0);
    // Deve conter azul, coral, branco do furo e o amarelo menor
    const hasYellow = palette.some((c) => c.a === 255 && c.r > 220 && c.g > 180 && c.b < 60);
    const hasBlue = palette.some((c) => c.a === 255 && c.r < 60 && c.b > 180);
    const hasCoral = palette.some((c) => c.a === 255 && c.r > 200 && c.g < 120 && c.b < 50);
    expect(hasYellow).toBe(true);
    expect(hasBlue).toBe(true);
    expect(hasCoral).toBe(true);
  });

  it.each(PRESET_LIST.map((p) => p.id))(
    'vetoriza imagem sintetica corretamente no preset %s',
    (presetId) => {
      const img = createSyntheticArtwork();
      const opts = getPresetOptions(presetId);
      const doc = traceImageData(img, opts);

      expect(doc.width).toBe(64);
      expect(doc.height).toBe(64);
      expect(doc.layers.length).toBeGreaterThan(0);
      expect(doc.stats.totalPaths).toBeGreaterThan(0);
      expect(doc.stats.totalSegments).toBeGreaterThan(0);
    },
  );
});

describe('Exportadores vetoriais', () => {
  it('converte Bezier quadratica em cubica preservando pontos extremos', () => {
    const [cx1, cy1, cx2, cy2, ex, ey] = quadToCubic(0, 0, 30, 60, 60, 0);
    expect(cx1).toBeCloseTo(20, 4);
    expect(cy1).toBeCloseTo(40, 4);
    expect(cx2).toBeCloseTo(40, 4);
    expect(cy2).toBeCloseTo(40, 4);
    expect(ex).toBe(60);
    expect(ey).toBe(0);
  });

  it('gera SVG valido (padrao, minificado e contorno) e componente React JSX', () => {
    const doc = traceImageData(createSyntheticArtwork(), getPresetOptions('logo'));

    const svgNormal = buildSvgString(doc, { strokeWidth: 0.25 });
    expect(svgNormal).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svgNormal).toContain('viewBox="0 0 64 64"');
    expect(svgNormal).toContain('<path d="M');

    const svgMin = buildSvgString(doc, { minify: true, strokeWidth: 0.25 });
    expect(svgMin).not.toContain('\n');

    const svgWire = buildSvgString(doc, { wireframe: true, wireframeColor: '#1d4ed8' });
    expect(svgWire).toContain('fill="none"');
    expect(svgWire).toContain('stroke="#1d4ed8"');

    const jsx = buildJsxString(doc, 'MeuVetor', 0.25);
    expect(jsx).toContain("import type { SVGProps } from 'react';");
    expect(jsx).toContain('export function MeuVetor(props: SVGProps<SVGSVGElement>)');
    expect(jsx).toContain('{...props}');
  });

  it('gera PDF vetorial 1.4 valido com operadores de curva e tabela xref', () => {
    const doc = traceImageData(createSyntheticArtwork(), getPresetOptions('ilustracao'));
    const bytes = buildPdfBytes(doc, 0.25);
    const text = new TextDecoder().decode(bytes);

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Type /Catalog');
    expect(text).toContain('/MediaBox [0 0 64 64]');
    expect(text).toContain('xref\n');
    expect(text).toContain('0000000000 65535 f \n');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('gera EPS vetorial 3.0 valido com BoundingBox e eofill', () => {
    const doc = traceImageData(createSyntheticArtwork(), getPresetOptions('logo'));
    const eps = buildEpsString(doc);

    expect(eps.startsWith('%!PS-Adobe-3.0 EPSF-3.0')).toBe(true);
    expect(eps).toContain('%%BoundingBox: 0 0 64 64');
    expect(eps).toContain('setrgbcolor');
    expect(eps).toContain('eofill');
    expect(eps.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('gera DXF CAD R12 valido com secoes HEADER, TABLES e ENTITIES', () => {
    const doc = traceImageData(createSyntheticArtwork(), getPresetOptions('silhueta'));
    const dxf = buildDxfString(doc);

    expect(dxf).toContain('HEADER');
    expect(dxf).toContain('TABLES');
    expect(dxf).toContain('ENTITIES');
    expect(dxf).toContain('POLYLINE');
    expect(dxf).toContain('VERTEX');
    expect(dxf).toContain('SEQEND');
    expect(dxf.trimEnd().endsWith('EOF')).toBe(true);
  });
});
