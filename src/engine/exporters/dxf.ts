import type { VectorDocument, VectorSubpath } from '../types';
import { formatNum, hexToAciColor, sampleQuadBezier } from './geometry';

function subpathToDxfVertices(
  subpath: VectorSubpath,
  docHeight: number,
  layerName: string,
): string[] {
  const { segments } = subpath;
  if (segments.length === 0) return [];

  const points: Array<[number, number]> = [[segments[0].x1, docHeight - segments[0].y1]];

  for (const seg of segments) {
    if (seg.type === 'Q' && typeof seg.x3 === 'number' && typeof seg.y3 === 'number') {
      const sampled = sampleQuadBezier(
        seg.x1,
        docHeight - seg.y1,
        seg.x2,
        docHeight - seg.y2,
        seg.x3,
        docHeight - seg.y3,
        6,
      );
      points.push(...sampled);
    } else {
      points.push([seg.x2, docHeight - seg.y2]);
    }
  }

  const lines: string[] = [
    '0',
    'POLYLINE',
    '8',
    layerName,
    '66',
    '1',
    '70',
    '1',
  ];

  for (const [x, y] of points) {
    lines.push('0', 'VERTEX', '8', layerName, '10', formatNum(x, 3), '20', formatNum(y, 3), '30', '0.0');
  }

  lines.push('0', 'SEQEND');
  return lines;
}

export function buildDxfString(doc: VectorDocument): string {
  const visibleLayers = doc.layers.filter((layer) => layer.visible);
  const w = formatNum(doc.width, 3);
  const h = formatNum(doc.height, 3);

  const lines: string[] = [
    '0',
    'SECTION',
    '2',
    'HEADER',
    '9',
    '$ACADVER',
    '1',
    'AC1009',
    '9',
    '$EXTMIN',
    '10',
    '0.0',
    '20',
    '0.0',
    '9',
    '$EXTMAX',
    '10',
    w,
    '20',
    h,
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'TABLES',
    '0',
    'TABLE',
    '2',
    'LAYER',
    '70',
    String(Math.max(1, visibleLayers.length)),
  ];

  for (let i = 0; i < visibleLayers.length; i += 1) {
    const layer = visibleLayers[i];
    const layerName = `COR_${i + 1}_${layer.color.replace('#', '').toUpperCase()}`;
    const aci = hexToAciColor(layer.color);
    lines.push(
      '0',
      'LAYER',
      '2',
      layerName,
      '70',
      '0',
      '62',
      String(aci),
      '6',
      'CONTINUOUS',
    );
  }

  lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');

  for (let i = 0; i < visibleLayers.length; i += 1) {
    const layer = visibleLayers[i];
    const layerName = `COR_${i + 1}_${layer.color.replace('#', '').toUpperCase()}`;

    for (const path of layer.paths) {
      lines.push(...subpathToDxfVertices(path.outer, doc.height, layerName));
      for (const hole of path.holes) {
        lines.push(...subpathToDxfVertices(hole, doc.height, layerName));
      }
    }
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}
