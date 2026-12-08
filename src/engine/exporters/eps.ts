import type { VectorDocument, VectorSubpath } from '../types';
import { formatNum, hexToRgb01, quadToCubic } from './geometry';

function emitSubpathEps(subpath: VectorSubpath, docHeight: number): string[] {
  const { segments } = subpath;
  if (segments.length === 0) return [];

  const ops: string[] = [
    `${formatNum(segments[0].x1, 2)} ${formatNum(docHeight - segments[0].y1, 2)} moveto`,
  ];

  for (const seg of segments) {
    if (seg.type === 'Q' && typeof seg.x3 === 'number' && typeof seg.y3 === 'number') {
      const [cx1, cy1, cx2, cy2, ex, ey] = quadToCubic(
        seg.x1,
        docHeight - seg.y1,
        seg.x2,
        docHeight - seg.y2,
        seg.x3,
        docHeight - seg.y3,
      );
      ops.push(
        `${formatNum(cx1, 2)} ${formatNum(cy1, 2)} ${formatNum(cx2, 2)} ${formatNum(cy2, 2)} ${formatNum(ex, 2)} ${formatNum(ey, 2)} curveto`,
      );
    } else {
      ops.push(
        `${formatNum(seg.x2, 2)} ${formatNum(docHeight - seg.y2, 2)} lineto`,
      );
    }
  }

  ops.push('closepath');
  return ops;
}

export function buildEpsString(doc: VectorDocument): string {
  const width = Math.max(1, Math.round(doc.width));
  const height = Math.max(1, Math.round(doc.height));
  const visibleLayers = doc.layers.filter((layer) => layer.visible);

  const lines: string[] = [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%BoundingBox: 0 0 ${width} ${height}`,
    '%%Creator: VetorizArt',
    '%%LanguageLevel: 2',
    '%%Pages: 1',
    '%%EndComments',
    '%%Page: 1 1',
    'gsave',
    '1 setlinejoin',
  ];

  for (const layer of visibleLayers) {
    const [r, g, b] = hexToRgb01(layer.color);
    lines.push(`${formatNum(r, 4)} ${formatNum(g, 4)} ${formatNum(b, 4)} setrgbcolor`);

    for (const path of layer.paths) {
      const outerOps = emitSubpathEps(path.outer, doc.height);
      if (outerOps.length === 0) continue;
      lines.push('newpath');
      lines.push(...outerOps);
      for (const hole of path.holes) {
        lines.push(...emitSubpathEps(hole, doc.height));
      }
      lines.push('eofill');
    }
  }

  lines.push('grestore', 'showpage', '%%EOF');
  return lines.join('\n');
}
