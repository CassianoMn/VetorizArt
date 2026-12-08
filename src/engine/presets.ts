import type { PresetId, VectorizeOptions } from './types';

export interface PresetDefinition {
  id: PresetId;
  label: string;
  description: string;
  options: VectorizeOptions;
}

export const PRESET_LIST: PresetDefinition[] = [
  {
    id: 'logo',
    label: 'Logo e ícone',
    description: 'Poucas cores chapadas, cantos nítidos e fundo limpo',
    options: {
      preset: 'logo',
      colors: 6,
      smoothing: 1.0,
      noiseFilter: 8,
      blurRadius: 0,
      rightAngleEnhance: true,
      strokeWidth: 0.25,
      removeBackground: true,
      bgTolerance: 24,
      threshold: 128,
      invert: false,
      maxDimension: 1000,
    },
  },
  {
    id: 'ilustracao',
    label: 'Ilustração',
    description: 'Equilíbrio entre fidelidade cromática e curvas fluidas',
    options: {
      preset: 'ilustracao',
      colors: 16,
      smoothing: 1.2,
      noiseFilter: 6,
      blurRadius: 0,
      rightAngleEnhance: false,
      strokeWidth: 0.35,
      removeBackground: false,
      bgTolerance: 22,
      threshold: 128,
      invert: false,
      maxDimension: 1000,
    },
  },
  {
    id: 'foto',
    label: 'Foto artística',
    description: 'Mais cores e suavização para efeito pôster detalhado',
    options: {
      preset: 'foto',
      colors: 28,
      smoothing: 1.5,
      noiseFilter: 10,
      blurRadius: 2,
      rightAngleEnhance: false,
      strokeWidth: 0.5,
      removeBackground: false,
      bgTolerance: 20,
      threshold: 128,
      invert: false,
      maxDimension: 900,
    },
  },
  {
    id: 'lineart',
    label: 'Line Art',
    description: 'Realça traços de desenho, esboços e contornos escuros',
    options: {
      preset: 'lineart',
      colors: 2,
      smoothing: 1.0,
      noiseFilter: 4,
      blurRadius: 0,
      rightAngleEnhance: false,
      strokeWidth: 0,
      removeBackground: true,
      bgTolerance: 24,
      threshold: 140,
      invert: false,
      maxDimension: 1100,
    },
  },
  {
    id: 'silhueta',
    label: 'Silhueta P&B',
    description: 'Alto contraste em duas cores para corte, estampa e CAD',
    options: {
      preset: 'silhueta',
      colors: 2,
      smoothing: 1.0,
      noiseFilter: 8,
      blurRadius: 0,
      rightAngleEnhance: true,
      strokeWidth: 0,
      removeBackground: true,
      bgTolerance: 24,
      threshold: 128,
      invert: false,
      maxDimension: 1100,
    },
  },
];

export const PRESET_MAP: Record<PresetId, PresetDefinition> = Object.fromEntries(
  PRESET_LIST.map((preset) => [preset.id, preset]),
) as Record<PresetId, PresetDefinition>;

export function getPresetOptions(presetId: PresetId): VectorizeOptions {
  return { ...PRESET_MAP[presetId].options };
}
