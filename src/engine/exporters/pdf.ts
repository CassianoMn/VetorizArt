import type { VectorDocument, VectorSubpath } from '../types';
import { formatNum, hexToRgb01, quadToCubic } from './geometry';

function emitSubpathPdf(subpath: VectorSubpath, docHeight: number): string {
  const { segments } = subpath;
  if (segments.length === 0) return '';

  const cmds: string[] = [
    `${formatNum(segments[0].x1, 2)} ${formatNum(docHeight - segments[0].y1, 2)} m`,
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
      cmds.push(
        `${formatNum(cx1, 2)} ${formatNum(cy1, 2)} ${formatNum(cx2, 2)} ${formatNum(cy2, 2)} ${formatNum(ex, 2)} ${formatNum(ey, 2)} c`,
      );
    } else {
      cmds.push(`${formatNum(seg.x2, 2)} ${formatNum(docHeight - seg.y2, 2)} l`);
    }
  }

  cmds.push('h');
  return cmds.join('\n');
}

/**
 * Gera um PDF 1.4 puramente vetorial com curvas cubicas exatas e tabela xref precisa.
 */
export function buildPdfBytes(doc: VectorDocument, strokeWidth = 0.25): Uint8Array {
  const width = Math.max(1, doc.width);
  const height = Math.max(1, doc.height);
  const visibleLayers = doc.layers.filter((layer) => layer.visible);

  const streamOps: string[] = ['1 j'];
  if (strokeWidth > 0) {
    streamOps.push(`${formatNum(strokeWidth, 2)} w`);
  }

  for (const layer of visibleLayers) {
    const [r, g, b] = hexToRgb01(layer.color);
    const rs = formatNum(r, 4);
    const gs = formatNum(g, 4);
    const bs = formatNum(b, 4);

    streamOps.push(`${rs} ${gs} ${bs} rg`);
    if (strokeWidth > 0) {
      streamOps.push(`${rs} ${gs} ${bs} RG`);
    }

    for (const path of layer.paths) {
      const outerCmds = emitSubpathPdf(path.outer, height);
      if (!outerCmds) continue;
      streamOps.push(outerCmds);
      for (const hole of path.holes) {
        const holeCmds = emitSubpathPdf(hole, height);
        if (holeCmds) streamOps.push(holeCmds);
      }
      streamOps.push(strokeWidth > 0 ? 'B*' : 'f*');
    }
  }

  const contentStream = `${streamOps.join('\n')}\n`;
  const encoder = new TextEncoder();
  const streamByteLength = encoder.encode(contentStream).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${formatNum(width, 2)} ${formatNum(height, 2)}] /Contents 4 0 R /Resources << >> >>\nendobj\n`,
    `4 0 obj\n<< /Length ${streamByteLength} >>\nstream\n${contentStream}endstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  const chunks: Uint8Array[] = [encoder.encode(header)];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].length;

  for (const objStr of objects) {
    offsets.push(currentOffset);
    const bytes = encoder.encode(objStr);
    chunks.push(bytes);
    currentOffset += bytes.length;
  }

  const xrefStart = currentOffset;
  const xrefLines: string[] = [
    `xref\n0 ${objects.length + 1}\n`,
    '0000000000 65535 f \n',
  ];

  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
  );

  const xrefBytes = encoder.encode(xrefLines.join(''));
  chunks.push(xrefBytes);

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }

  return result;
}
