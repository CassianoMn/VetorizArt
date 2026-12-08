import { useState } from 'react';
import {
  ChevronDown,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { PRESET_LIST } from '../engine/presets';
import type { PresetId, VectorDocument, VectorizeOptions } from '../engine/types';

export type ExportFormat = 'svg' | 'pdf' | 'eps' | 'dxf' | 'png' | 'webp';

interface ControlSidebarProps {
  options: VectorizeOptions;
  document: VectorDocument | null;
  isProcessing: boolean;
  rasterScale: 1 | 2 | 4;
  onChangeRasterScale: (scale: 1 | 2 | 4) => void;
  onSelectPreset: (presetId: PresetId) => void;
  onUpdateOptions: (patch: Partial<VectorizeOptions>) => void;
  onRecolorLayer: (layerId: string, color: string) => void;
  onToggleLayer: (layerId: string) => void;
  onExport: (format: ExportFormat) => void;
  onCopySvg: () => void;
  onCopyJsx: () => void;
  onOpenCode: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: SliderRowProps) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[13px]">
        <label htmlFor={id} className="font-medium text-[var(--text-primary)]">
          {label}
        </label>
        <span className="tabular-nums text-[var(--text-secondary)]">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider h-1.5 w-full cursor-pointer rounded-lg bg-[var(--bg-subtle)]"
      />
    </div>
  );
}

export function ControlSidebar({
  options,
  document,
  isProcessing,
  rasterScale,
  onChangeRasterScale,
  onSelectPreset,
  onUpdateOptions,
  onRecolorLayer,
  onToggleLayer,
  onExport,
  onCopySvg,
  onCopyJsx,
  onOpenCode,
}: ControlSidebarProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const isMonochromePreset =
    options.preset === 'silhueta' || options.preset === 'lineart';

  return (
    <aside
      aria-label="Controles de vetorização e exportação"
      className="w-full shrink-0 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] md:w-[332px] md:overflow-y-auto md:border-t-0 md:border-l xl:w-[360px]"
    >
      {/* Secao 1: Estilo de vetorizacao */}
      <div className="border-b border-[var(--border-hairline)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Estilo de vetorização
        </h2>
        <div className="mt-3 space-y-1.5" role="radiogroup" aria-label="Presets de vetorização">
          {PRESET_LIST.map((preset) => {
            const selected = options.preset === preset.id;
            return (
              <label
                key={preset.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-transparent hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <input
                  type="radio"
                  name="vector-preset"
                  value={preset.id}
                  checked={selected}
                  onChange={() => onSelectPreset(preset.id)}
                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {preset.label}
                  </span>
                  <span className="block text-[13px] text-[var(--text-secondary)]">
                    {preset.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Secao 2: Exportar */}
      <div className="border-b border-[var(--border-hairline)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Exportar vetor e imagem
        </h2>

        <button
          type="button"
          disabled={!document || isProcessing}
          onClick={() => onExport('svg')}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          <span>Baixar SVG</span>
        </button>

        {/* Outros formatos vetoriais */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'pdf', label: 'PDF' },
              { id: 'eps', label: 'EPS' },
              { id: 'dxf', label: 'DXF' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!document || isProcessing}
              onClick={() => onExport(item.id)}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Exportacao raster em alta resolucao */}
        <div className="mt-3 flex items-center gap-2">
          <div className="grid flex-1 grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!document || isProcessing}
              onClick={() => onExport('png')}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              PNG {rasterScale}x
            </button>
            <button
              type="button"
              disabled={!document || isProcessing}
              onClick={() => onExport('webp')}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              WebP {rasterScale}x
            </button>
          </div>

          <div
            role="group"
            aria-label="Escala de exportação PNG e WebP"
            className="inline-flex h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
          >
            {([1, 2, 4] as const).map((scale) => {
              const active = rasterScale === scale;
              return (
                <button
                  key={scale}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeRasterScale(scale)}
                  className={`rounded-md px-2 text-[13px] font-medium tabular-nums transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {scale}x
                </button>
              );
            })}
          </div>
        </div>

        {/* Acoes rapidas de codigo */}
        <div className="mt-3 flex flex-wrap items-center gap-2 pt-1 text-[13px]">
          <button
            type="button"
            disabled={!document}
            onClick={onCopySvg}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copiar SVG</span>
          </button>
          <button
            type="button"
            disabled={!document}
            onClick={onCopyJsx}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copiar JSX</span>
          </button>
          <button
            type="button"
            disabled={!document}
            onClick={onOpenCode}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Ver código</span>
          </button>
        </div>
      </div>

      {/* Secao 3: Ajustes avancados (recolhida por padrao) */}
      <div className="p-5">
        <button
          type="button"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((open) => !open)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Ajustes avançados
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--text-secondary)] transition-transform ${
              advancedOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {advancedOpen && (
          <div className="mt-4 space-y-4">
            {/* Remocao de fundo */}
            <div className="space-y-3 border-b border-[var(--border-hairline)] pb-4">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Remover fundo automaticamente
                </span>
                <input
                  type="checkbox"
                  checked={options.removeBackground}
                  onChange={(e) =>
                    onUpdateOptions({ removeBackground: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              {options.removeBackground && !isMonochromePreset && (
                <SliderRow
                  id="opt-bg-tol"
                  label="Tolerância de fundo"
                  value={options.bgTolerance}
                  min={5}
                  max={75}
                  onChange={(val) => onUpdateOptions({ bgTolerance: val })}
                />
              )}
            </div>

            {/* Sliders especificos de modo ou cores */}
            <div className="space-y-3.5">
              {isMonochromePreset ? (
                <>
                  <SliderRow
                    id="opt-threshold"
                    label={
                      options.preset === 'lineart'
                        ? 'Sensibilidade de traço'
                        : 'Limiar de contraste'
                    }
                    value={options.threshold}
                    min={40}
                    max={220}
                    onChange={(val) => onUpdateOptions({ threshold: val })}
                  />
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      Inverter claro e escuro
                    </span>
                    <input
                      type="checkbox"
                      checked={options.invert}
                      onChange={(e) => onUpdateOptions({ invert: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                  </label>
                </>
              ) : (
                <>
                  <SliderRow
                    id="opt-colors"
                    label="Quantidade de cores"
                    value={options.colors}
                    min={2}
                    max={48}
                    onChange={(val) => onUpdateOptions({ colors: val })}
                  />
                  <SliderRow
                    id="opt-blur"
                    label="Suavização prévia (blur)"
                    value={options.blurRadius}
                    min={0}
                    max={5}
                    unit=" px"
                    onChange={(val) => onUpdateOptions({ blurRadius: val })}
                  />
                </>
              )}

              <SliderRow
                id="opt-smoothing"
                label="Suavização de curvas"
                value={options.smoothing}
                min={0.2}
                max={3.5}
                step={0.1}
                onChange={(val) => onUpdateOptions({ smoothing: val })}
              />

              <SliderRow
                id="opt-noise"
                label="Filtro de ruído mínimo"
                value={options.noiseFilter}
                min={0}
                max={32}
                onChange={(val) => onUpdateOptions({ noiseFilter: val })}
              />

              <SliderRow
                id="opt-stroke"
                label="Reforço de junção (contorno)"
                value={options.strokeWidth}
                min={0}
                max={2}
                step={0.05}
                unit=" px"
                onChange={(val) => onUpdateOptions({ strokeWidth: val })}
              />

              <SliderRow
                id="opt-max-dim"
                label="Resolução de trabalho"
                value={options.maxDimension}
                min={400}
                max={1600}
                step={100}
                unit=" px"
                onChange={(val) => onUpdateOptions({ maxDimension: val })}
              />

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Realçar cantos retos (90°)
                </span>
                <input
                  type="checkbox"
                  checked={options.rightAngleEnhance}
                  onChange={(e) =>
                    onUpdateOptions({ rightAngleEnhance: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>

            {/* Paleta gerada e edicao instantanea de cores */}
            {document && document.layers.length > 0 && (
              <div className="border-t border-[var(--border-hairline)] pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    Paleta gerada ({document.layers.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectPreset(options.preset)}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restaurar preset</span>
                  </button>
                </div>

                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {document.layers.map((layer) => (
                    <div
                      key={layer.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1.5"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                        <input
                          type="color"
                          value={layer.color}
                          aria-label={`Alterar cor ${layer.color}`}
                          onChange={(e) => onRecolorLayer(layer.id, e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0"
                        />
                        <span
                          className={`text-[13px] font-medium uppercase tabular-nums ${
                            layer.visible
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] line-through'
                          }`}
                        >
                          {layer.color}
                        </span>
                      </label>

                      <span className="text-[13px] tabular-nums text-[var(--text-secondary)]">
                        {layer.paths.length}
                      </span>

                      <button
                        type="button"
                        onClick={() => onToggleLayer(layer.id)}
                        aria-label={
                          layer.visible
                            ? `Ocultar camada ${layer.color}`
                            : `Exibir camada ${layer.color}`
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        {layer.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
