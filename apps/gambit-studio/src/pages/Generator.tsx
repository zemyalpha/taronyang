import { useEffect, useMemo, useState } from 'react'
import CopyButton from '../components/CopyButton'
import { useBackground } from '../context/BackgroundContext'
import {
  DEFAULT_DARK_BG,
  GRADIENT_PRESETS,
  clearPageBackground,
  gradientCss,
  loadPageBackground,
  makeStop,
  normalizeHex,
  randomGradient,
  savePageBackground,
} from '../lib/gradient'
import type {
  GradientConfig,
  GradientStop,
  GradientType,
  RadialShape,
} from '../lib/gradient'
import { loadJSON, saveJSON } from '../lib/storage'

const MAX_STOPS = 8

const TYPES: { value: GradientType; label: string }[] = [
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
  { value: 'conic', label: 'Conic' },
]

const controlButton =
  'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400'
const controlGhost = `${controlButton} bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10`

function StopRow({
  stop,
  onChange,
  onRemove,
  canRemove,
}: {
  stop: GradientStop
  onChange: (stop: GradientStop) => void
  onRemove: () => void
  canRemove: boolean
}) {
  const [draft, setDraft] = useState(stop.color)
  useEffect(() => {
    setDraft(stop.color)
  }, [stop.color])

  function commit(value: string): void {
    const normalized = normalizeHex(value)
    if (normalized) {
      setDraft(normalized)
      onChange({ ...stop, color: normalized })
    } else {
      setDraft(stop.color)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-2">
      <input
        type="color"
        value={stop.color}
        onChange={(e) => onChange({ ...stop, color: e.target.value })}
        aria-label={`Color for stop at ${stop.position}%`}
        className="h-9 w-12 cursor-pointer rounded border border-white/15 bg-transparent p-0.5"
      />
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit(draft)
        }}
        spellCheck={false}
        aria-label="Hex color value"
        className="w-24 rounded-md bg-slate-950/80 px-2 py-1.5 font-mono text-sm text-slate-200 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-400"
      />
      <input
        type="range"
        min={0}
        max={100}
        value={stop.position}
        onChange={(e) => onChange({ ...stop, position: Number(e.target.value) })}
        aria-label={`Position for stop at ${stop.position}%`}
        className="h-2 w-40 accent-indigo-400"
      />
      <span className="w-12 text-right font-mono text-sm tabular-nums text-slate-400">
        {stop.position}%
      </span>
      <button
        type="button"
        onClick={onRemove}
        disabled={!canRemove}
        aria-label={`Remove stop at ${stop.position}%`}
        className="rounded-md bg-white/5 px-2 py-1 text-sm text-slate-300 ring-1 ring-white/10 transition-colors hover:bg-red-500/20 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Remove
      </button>
    </li>
  )
}

export default function Generator() {
  const { setBackgroundCss } = useBackground()
  const [config, setConfig] = useState<GradientConfig>(
    () => loadJSON<GradientConfig>('gradient-config') ?? GRADIENT_PRESETS[0].config,
  )
  const [applyAsPageBg, setApplyAsPageBg] = useState(() => loadPageBackground() !== null)

  const css = useMemo(() => gradientCss(config), [config])

  useEffect(() => {
    saveJSON('gradient-config', config)
  }, [config])

  useEffect(() => {
    if (applyAsPageBg) {
      savePageBackground(css)
      setBackgroundCss(css)
    } else {
      clearPageBackground()
      setBackgroundCss(DEFAULT_DARK_BG)
    }
  }, [applyAsPageBg, css, setBackgroundCss])

  function update(partial: Partial<GradientConfig>): void {
    setConfig((prev) => ({ ...prev, ...partial }))
  }

  function updateStop(next: GradientStop): void {
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.map((stop) => (stop.id === next.id ? next : stop)),
    }))
  }

  function removeStop(id: string): void {
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.filter((stop) => stop.id !== id),
    }))
  }

  function addStop(): void {
    setConfig((prev) => {
      if (prev.stops.length >= MAX_STOPS) return prev
      const maxPosition = prev.stops.reduce((max, stop) => Math.max(max, stop.position), 0)
      const position = Math.min(100, maxPosition + 25)
      return { ...prev, stops: [...prev.stops, makeStop('#94a3b8', position)] }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Gradient Background Lab
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Design a themed background, copy the CSS, or apply it across the app.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4" aria-label="Gradient preview">
          <div
            data-testid="gradient-preview"
            role="img"
            aria-label="Live gradient preview"
            className="aspect-[16/10] w-full rounded-2xl shadow-2xl ring-1 ring-white/15"
            style={{ background: css }}
          />
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-900/60 p-4 ring-1 ring-white/10">
            <input
              type="checkbox"
              checked={applyAsPageBg}
              onChange={(e) => setApplyAsPageBg(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-indigo-500"
            />
            <span className="text-sm text-slate-300">
              Use as themed page background
              <span className="mt-0.5 block text-xs text-slate-500">
                Saved in this browser — the Puzzle Solver page will pick it up too.
              </span>
            </span>
          </label>
          <div className="rounded-xl bg-slate-950/70 p-4 ring-1 ring-white/10">
            <code
              data-testid="gradient-css"
              className="block break-all font-mono text-sm leading-relaxed text-emerald-300"
            >
              {css}
            </code>
            <div className="mt-3">
              <CopyButton value={css} label="Copy CSS" />
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-2xl bg-slate-900/60 p-4 ring-1 ring-white/10 sm:p-5" aria-label="Gradient controls">
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Type
            </h2>
            <div className="flex gap-1.5" role="group" aria-label="Gradient type">
              {TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  aria-pressed={config.type === type.value}
                  onClick={() => update({ type: type.value })}
                  className={`${controlGhost} flex-1 ${
                    config.type === type.value
                      ? 'bg-indigo-500/25 text-indigo-100 ring-indigo-400/40'
                      : ''
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {config.type !== 'radial' && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Angle
                </h2>
                <span className="font-mono text-sm tabular-nums text-slate-300">
                  {config.angle}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={config.angle}
                onChange={(e) => update({ angle: Number(e.target.value) })}
                aria-label="Gradient angle in degrees"
                className="h-2 w-full accent-indigo-400"
              />
            </div>
          )}

          {config.type === 'radial' && (
            <div className="space-y-3">
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Shape
                </h2>
                <div className="flex gap-1.5" role="group" aria-label="Radial shape">
                  {(['circle', 'ellipse'] as const).map((shape: RadialShape) => (
                    <button
                      key={shape}
                      type="button"
                      aria-pressed={config.shape === shape}
                      onClick={() => update({ shape })}
                      className={`${controlGhost} flex-1 capitalize ${
                        config.shape === shape
                          ? 'bg-indigo-500/25 text-indigo-100 ring-indigo-400/40'
                          : ''
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Center X
                  </h2>
                  <span className="font-mono text-sm tabular-nums text-slate-300">
                    {config.position.x}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.position.x}
                  onChange={(e) =>
                    update({ position: { ...config.position, x: Number(e.target.value) } })
                  }
                  aria-label="Radial center X position"
                  className="h-2 w-full accent-indigo-400"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Center Y
                  </h2>
                  <span className="font-mono text-sm tabular-nums text-slate-300">
                    {config.position.y}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.position.y}
                  onChange={(e) =>
                    update({ position: { ...config.position, y: Number(e.target.value) } })
                  }
                  aria-label="Radial center Y position"
                  className="h-2 w-full accent-indigo-400"
                />
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Color stops
              </h2>
              <button
                type="button"
                onClick={addStop}
                disabled={config.stops.length >= MAX_STOPS}
                className={controlGhost}
              >
                Add stop
              </button>
            </div>
            <ul className="space-y-2.5">
              {config.stops.map((stop) => (
                <StopRow
                  key={stop.id}
                  stop={stop}
                  onChange={updateStop}
                  onRemove={() => removeStop(stop.id)}
                  canRemove={config.stops.length > 2}
                />
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfig(randomGradient())}
              className="rounded-lg bg-indigo-500 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-400"
            >
              Randomize
            </button>
            {GRADIENT_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => setConfig(preset.config)}
                className="flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-xs font-medium text-slate-200 ring-1 ring-white/10 transition-colors hover:bg-white/10"
              >
                <span
                  aria-hidden
                  className="h-6 w-6 rounded-full ring-1 ring-white/20"
                  style={{ background: gradientCss(preset.config) }}
                />
                {preset.name}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
