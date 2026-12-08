# VetorizArt

Aplicacao web para vetorizacao de imagens e artes diretamente no navegador, utilizando Web Worker para manter a interface fluida e exportacao local sem envio de arquivos para servidores externos.

Acesse em producao: https://cassianomn.github.io/VetorizArt/

## Recursos principais

- **Presets prontos para uso**: Logo e icone, Ilustracao, Foto artistica, Line Art e Silhueta P&B.
- **Formatos de entrada**: PNG, JPG/JPEG, WebP, BMP, GIF, AVIF, ICO e SVG (upload, arrastar e soltar ou colar com `Ctrl+V`), alem de 4 artes de exemplo integradas.
- **Formatos de exportacao**:
  - **Vetoriais**: SVG (otimizado), PDF 1.4 vetorial, EPS 3.0 e DXF R12 (para corte a laser e CAD).
  - **Raster em alta resolucao**: PNG e WebP em 1x, 2x ou 4x.
  - **Codigo**: copia direta do codigo SVG e de componente React TypeScript (JSX).
- **Inspecao e ajustes avancados**: modo de comparacao Antes/Depois interativo, modo contorno (wireframe), zoom/pan, remocao automatica de fundo conectado as bordas, ajuste de cores, suavizacao, filtro de ruido, limiar monocromatico e edicao/ocultacao individual da paleta gerada.
- **Tema claro e escuro**: estudio claro por padrao com alternancia opcional para tema escuro.

## Tecnologias utilizadas

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Web Worker dedicado com `imagetracerjs` e pre-processamento customizado
- Exportadores proprios em TypeScript para SVG, JSX, PDF, EPS e DXF
- Vitest para testes automatizados

## Desenvolvimento local

```bash
npm install
npm run dev
```

Outros comandos uteis:

```bash
npm test
npm run typecheck
npm run build
npm run preview
```
