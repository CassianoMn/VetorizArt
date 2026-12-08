import type { PresetId } from './types';

export interface SampleArt {
  id: string;
  title: string;
  subtitle: string;
  recommendedPreset: PresetId;
  fileName: string;
  render: () => Promise<File>;
}

function canvasToFile(canvas: HTMLCanvasElement, fileName: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Não foi possível gerar a arte de exemplo.'));
        return;
      }
      resolve(new File([blob], fileName, { type: 'image/png' }));
    }, 'image/png');
  });
}

function createCanvas(size = 560): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponível.');
  }
  return [canvas, ctx];
}

export const SAMPLE_ARTS: SampleArt[] = [
  {
    id: 'prisma',
    title: 'Logo Prisma',
    subtitle: 'Emblema geométrico em cores chapadas',
    recommendedPreset: 'logo',
    fileName: 'logo-prisma.png',
    render: async () => {
      const [canvas, ctx] = createCanvas(560);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 560, 560);

      // Triangulo base azul profundo
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(280, 92);
      ctx.lineTo(466, 424);
      ctx.lineTo(94, 424);
      ctx.closePath();
      ctx.fill();

      // Faceta esquerda ciano
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(280, 92);
      ctx.lineTo(280, 424);
      ctx.lineTo(94, 424);
      ctx.closePath();
      ctx.fill();

      // Faceta direita coral
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(280, 212);
      ctx.lineTo(466, 424);
      ctx.lineTo(280, 424);
      ctx.closePath();
      ctx.fill();

      // Nucleo branco recortado
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(280, 248);
      ctx.lineTo(352, 372);
      ctx.lineTo(208, 372);
      ctx.closePath();
      ctx.fill();

      // Esfera de destaque
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(280, 178, 28, 0, Math.PI * 2);
      ctx.fill();

      return canvasToFile(canvas, 'logo-prisma.png');
    },
  },
  {
    id: 'botanica',
    title: 'Folha Solar',
    subtitle: 'Ilustração botânica estilizada',
    recommendedPreset: 'ilustracao',
    fileName: 'folha-solar.png',
    render: async () => {
      const [canvas, ctx] = createCanvas(560);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 560, 560);

      // Sol de fundo
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(348, 200, 118, 0, Math.PI * 2);
      ctx.fill();

      // Arco decorativo areia
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(215, 345, 132, 0, Math.PI * 2);
      ctx.fill();

      // Folha principal verde esmeralda
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.moveTo(156, 434);
      ctx.quadraticCurveTo(138, 176, 392, 134);
      ctx.quadraticCurveTo(408, 386, 156, 434);
      ctx.closePath();
      ctx.fill();

      // Metade iluminada da folha
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(156, 434);
      ctx.quadraticCurveTo(260, 270, 392, 134);
      ctx.quadraticCurveTo(138, 176, 156, 434);
      ctx.closePath();
      ctx.fill();

      // Nervura central e caule
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128, 464);
      ctx.quadraticCurveTo(252, 288, 368, 158);
      ctx.stroke();

      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(222, 344);
      ctx.lineTo(298, 336);
      ctx.moveTo(262, 290);
      ctx.lineTo(234, 218);
      ctx.moveTo(300, 240);
      ctx.lineTo(356, 232);
      ctx.stroke();

      return canvasToFile(canvas, 'folha-solar.png');
    },
  },
  {
    id: 'montanha',
    title: 'Montanha Ink',
    subtitle: 'Traço artístico em estilo gravura',
    recommendedPreset: 'lineart',
    fileName: 'montanha-ink.png',
    render: async () => {
      const [canvas, ctx] = createCanvas(560);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 560, 560);

      ctx.strokeStyle = '#111827';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Moldura circular
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(280, 280, 206, 0, Math.PI * 2);
      ctx.stroke();

      // Sol em tracos
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(366, 178, 38, 0, Math.PI * 2);
      ctx.stroke();

      // Pico principal
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(96, 364);
      ctx.lineTo(236, 178);
      ctx.lineTo(318, 286);
      ctx.lineTo(378, 224);
      ctx.lineTo(466, 364);
      ctx.stroke();

      // Hachuras na encosta
      ctx.lineWidth = 7;
      for (let i = 0; i < 6; i += 1) {
        const y = 236 + i * 22;
        ctx.beginPath();
        ctx.moveTo(236, y - 24);
        ctx.lineTo(286 + i * 8, y + 6);
        ctx.stroke();
      }

      // Ondas de rio
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(116, 404);
      ctx.quadraticCurveTo(210, 380, 280, 404);
      ctx.quadraticCurveTo(350, 428, 444, 404);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(154, 440);
      ctx.quadraticCurveTo(236, 422, 314, 440);
      ctx.quadraticCurveTo(366, 452, 406, 438);
      ctx.stroke();

      return canvasToFile(canvas, 'montanha-ink.png');
    },
  },
  {
    id: 'gato',
    title: 'Gato Silhueta',
    subtitle: 'Forma sólida ideal para recorte e adesivo',
    recommendedPreset: 'silhueta',
    fileName: 'gato-silhueta.png',
    render: async () => {
      const [canvas, ctx] = createCanvas(560);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 560, 560);

      ctx.fillStyle = '#111318';

      // Corpo sentado
      ctx.beginPath();
      ctx.ellipse(274, 356, 86, 114, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeca
      ctx.beginPath();
      ctx.arc(274, 198, 66, 0, Math.PI * 2);
      ctx.fill();

      // Orelha esquerda
      ctx.beginPath();
      ctx.moveTo(214, 178);
      ctx.lineTo(206, 102);
      ctx.lineTo(260, 144);
      ctx.closePath();
      ctx.fill();

      // Orelha direita
      ctx.beginPath();
      ctx.moveTo(334, 178);
      ctx.lineTo(342, 102);
      ctx.lineTo(288, 144);
      ctx.closePath();
      ctx.fill();

      // Cauda curvada
      ctx.strokeStyle = '#111318';
      ctx.lineWidth = 30;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(332, 438);
      ctx.bezierCurveTo(458, 438, 464, 304, 398, 286);
      ctx.stroke();

      // Olhos vazados para gerar furos vetoriais
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(250, 196, 11, 15, -0.15, 0, Math.PI * 2);
      ctx.ellipse(298, 196, 11, 15, 0.15, 0, Math.PI * 2);
      ctx.fill();

      return canvasToFile(canvas, 'gato-silhueta.png');
    },
  },
];
