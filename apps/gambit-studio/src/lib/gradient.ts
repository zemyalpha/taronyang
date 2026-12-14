export type GradientType = 'linear' | 'radial' | 'conic'
export type RadialShape = 'circle' | 'ellipse'

export interface GradientStop {
  id: string
  color: string
  position: number
}

export interface GradientConfig {
  type: GradientType
  /** Degrees; used by linear and conic gradients. */
  angle: number
  shape: RadialShape
  /** Percentage position of the radial center. */
  position: { x: number; y: number }
  stops: GradientStop[]
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

let stopCounter = 0

export function makeStop(color: string, position: number): GradientStop {
  stopCounter += 1
  return { id: `stop-${stopCounter}-${Math.random().toString(36).slice(2, 8)}`, color, position }
}

export function normalizeHex(input: string): string | null {
  const value = input.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const [r, g, b] = value.slice(1).split('')
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  return null
}

export function gradientCss(config: GradientConfig): string {
  const stops = [...config.stops]
    .sort((a, b) => a.position - b.position)
    .map((stop) => `${stop.color} ${clamp(Math.round(stop.position), 0, 100)}%`)
    .join(', ')
  const angle = clamp(Math.round(config.angle), 0, 359)
  switch (config.type) {
    case 'radial': {
      const x = clamp(Math.round(config.position.x), 0, 100)
      const y = clamp(Math.round(config.position.y), 0, 100)
      return `radial-gradient(${config.shape} at ${x}% ${y}%, ${stops})`
    }
    case 'conic':
      return `conic-gradient(from ${angle}deg, ${stops})`
    default:
      return `linear-gradient(${angle}deg, ${stops})`
  }
}

function hslToHex(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (n: number): string => {
    const k = (n + h / 30) % 12
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function randomGradient(): GradientConfig {
  const type = pick(['linear', 'radial', 'conic'] as const)
  const baseHue = Math.floor(Math.random() * 360)
  const count = 2 + Math.floor(Math.random() * 3)
  const stops: GradientStop[] = []
  for (let i = 0; i < count; i++) {
    const hue = (baseHue + i * (25 + Math.floor(Math.random() * 45))) % 360
    const saturation = 65 + Math.floor(Math.random() * 25)
    const lightness = 42 + Math.floor(Math.random() * 28)
    const position = count === 1 ? 0 : Math.round((i / (count - 1)) * 100)
    stops.push(makeStop(hslToHex(hue, saturation, lightness), position))
  }
  return {
    type,
    angle: Math.floor(Math.random() * 360),
    shape: 'circle',
    position: { x: 50, y: 50 },
    stops,
  }
}

function preset(
  name: string,
  type: GradientType,
  angle: number,
  colors: [string, string] | [string, string, string],
): { name: string; config: GradientConfig } {
  const positions = colors.length === 2 ? [0, 100] : [0, 50, 100]
  return {
    name,
    config: {
      type,
      angle,
      shape: 'circle',
      position: { x: 50, y: 50 },
      stops: colors.map((color, i) => makeStop(color, positions[i])),
    },
  }
}

export const GRADIENT_PRESETS: { name: string; config: GradientConfig }[] = [
  preset('Sunset', 'linear', 135, ['#ff9a9e', '#fad0c4']),
  preset('Ocean', 'linear', 135, ['#2193b0', '#6dd5ed']),
  preset('Purple Haze', 'linear', 160, ['#667eea', '#764ba2']),
  preset('Peach', 'linear', 45, ['#ffecd2', '#fcb69f']),
  preset('Midnight', 'radial', 0, ['#232526', '#414345']),
  preset('Emerald Glow', 'radial', 0, ['#022c22', '#34d399', '#a7f3d0']),
]

export const DEFAULT_DARK_BG =
  'radial-gradient(1100px 700px at 15% -10%, rgba(99, 102, 241, 0.16), transparent 60%), ' +
  'radial-gradient(900px 600px at 90% 0%, rgba(52, 211, 153, 0.10), transparent 55%), ' +
  'linear-gradient(180deg, #0b1220 0%, #020617 100%)'

// --- Page background persistence (shared across pages) ---

export const PAGE_BG_KEY = 'page-background'

export function loadPageBackground(): string | null {
  try {
    return window.localStorage.getItem(`gambit-studio:${PAGE_BG_KEY}`)
  } catch {
    return null
  }
}

export function savePageBackground(css: string): void {
  try {
    window.localStorage.setItem(`gambit-studio:${PAGE_BG_KEY}`, css)
  } catch {
    // Best-effort.
  }
}

export function clearPageBackground(): void {
  try {
    window.localStorage.removeItem(`gambit-studio:${PAGE_BG_KEY}`)
  } catch {
    // Best-effort.
  }
}
