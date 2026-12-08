import type { VectorDocument, VectorPath, VectorSubpath } from '../types';
import { formatNum } from './geometry';

export interface SvgExportOptions {
  wireframe?: boolean;
  wireframeColor?: string;
  minify?: boolean;
  strokeWidth?: number;
  roundCoords?: number;
}

function subpathToD(subpath: VectorSubpath, decimals: number): string {
  const { segments } = subpath;
  if (segments.length === 0) return '';

  const parts: string[] = [
    `M${formatNum(segments[0].x1, decimals)} ${formatNum(segments[0].y1, decimals)}`,
  ];

  for (const seg of segments) {
    if (seg.type === 'Q' && typeof seg.x3 === 'number' && typeof seg.y3 === 'number') {
      parts.push(
        `Q${formatNum(seg.x2, decimals)} ${formatNum(seg.y2, decimals)} ${formatNum(seg.x3, decimals)} ${formatNum(seg.y3, decimals)}`,
      );
    } else {
      parts.push(`L${formatNum(seg.x2, decimals)} ${formatNum(seg.y2, decimals)}`);
    }
  }

  parts.push('Z');
  return parts.join(' ');
}

export function pathToD(path: VectorPath, decimals = 2): string {
  const subpaths = [subpathToD(path.outer, decimals)];
  for (const hole of path.holes) {
    const holeD = subpathToD(hole, decimals);
    if (holeD) subpaths.push(holeD);
  }
  return subpaths.filter(Boolean).join(' ');
}

export function buildSvgString(
  doc: VectorDocument,
  options: SvgExportOptions = {},
): string {
  const {
    wireframe = false,
    wireframeColor = '#2563eb',
    minify = false,
    strokeWidth = 0.25,
    roundCoords = 2,
  } = options;

  const nl = minify ? '' : '\n';
  const indent1 = minify ? '' : '  ';
  const indent2 = minify ? '' : '    ';

  const visibleLayers = doc.layers.filter((layer) => layer.visible);
  const w = formatNum(doc.width, 0);
  const h = formatNum(doc.height, 0);

  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">`,
  ];

  const wireStrokeWidth = formatNum(Math.max(0.75, Math.min(doc.width, doc.height) * 0.002), 2);

  for (const layer of visibleLayers) {
    const attrs: string[] = [`data-layer="${layer.id}"`];

    if (wireframe) {
      attrs.push('fill="none"');
      attrs.push(`stroke="${wireframeColor}"`);
      attrs.push(`stroke-width="${wireStrokeWidth}"`);
      attrs.push('stroke-linejoin="round"');
    } else {
      attrs.push(`fill="${layer.color}"`);
      if (layer.alpha < 0.995) {
        attrs.push(`fill-opacity="${formatNum(layer.alpha, 3)}"`);
      }
      if (strokeWidth > 0) {
        attrs.push(`stroke="${layer.color}"`);
        attrs.push(`stroke-width="${formatNum(strokeWidth, 2)}"`);
        attrs.push('stroke-linejoin="round"');
      }
    }

    lines.push(`${indent1}<g ${attrs.join(' ')}>`);
    for (const path of layer.paths) {
      const d = pathToD(path, roundCoords);
      if (!d) continue;
      const ruleAttr = path.holes.length > 0 ? ' fill-rule="evenodd"' : '';
      lines.push(`${indent2}<path d="${d}"${ruleAttr} />`);
    }
    lines.push(`${indent1}</g>`);
  }

  lines.push('</svg>');
  return lines.join(nl);
}

export function buildJsxString(
  doc: VectorDocument,
  componentName = 'VetorArte',
  strokeWidth = 0.25,
): string {
  const safeName = componentName.replace(/[^A-Za-z0-9]/g, '') || 'VetorArte';
  const w = formatNum(doc.width, 0);
  const h = formatNum(doc.height, 0);
  const visibleLayers = doc.layers.filter((layer) => layer.visible);

  const layerLines: string[] = [];
  for (const layer of visibleLayers) {
    const attrs: string[] = [`fill="${layer.color}"`];
    if (layer.alpha < 0.995) {
      attrs.push(`fillOpacity={${formatNum(layer.alpha, 3)}}`);
    }
    if (strokeWidth > 0) {
      attrs.push(`stroke="${layer.color}"`);
      attrs.push(`strokeWidth={${formatNum(strokeWidth, 2)}}`);
      attrs.push('strokeLinejoin="round"');
    }
    layerLines.push(`      <g ${attrs.join(' ')}>`);
    for (const path of layer.paths) {
      const d = pathToD(path, 2);
      if (!d) continue;
      const ruleAttr = path.holes.length > 0 ? ' fillRule="evenodd"' : '';
      layerLines.push(`        <path d="${d}"${ruleAttr} />`);
    }
    layerLines.push('      </g>');
  }

  return [
    "import type { SVGProps } from 'react';",
    '',
    `export function ${safeName}(props: SVGProps<SVGSVGElement>) {`,
    '  return (',
    '    <svg',
    '      xmlns="http://www.w3.org/2000/svg"',
    `      viewBox="0 0 ${w} ${h}"`,
    `      width={${w}}`,
    `      height={${h}}`,
    '      fill="none"',
    '      {...props}',
    '    >',
    ...layerLines,
    '    </svg>',
    '  );',
    '}',
  ].join('\n');
}
