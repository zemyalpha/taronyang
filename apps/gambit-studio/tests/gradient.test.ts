import { describe, expect, it } from 'vitest'
import {
  GRADIENT_PRESETS,
  gradientCss,
  makeStop,
  normalizeHex,
  randomGradient,
} from '../src/lib/gradient'
import type { GradientConfig, GradientStop } from '../src/lib/gradient'

const stop = (id: string, color: string, position: number): GradientStop => ({
  id,
  color,
  position,
})

const config = (partial: Partial<GradientConfig>): GradientConfig => ({
  type: 'linear',
  angle: 135,
  shape: 'circle',
  position: { x: 50, y: 50 },
  stops: [stop('a', '#ff9a9e', 0), stop('b', '#fad0c4', 100)],
  ...partial,
})

describe('gradientCss', () => {
  it('renders linear gradients with an angle', () => {
    expect(gradientCss(config({}))).toBe(
      'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)',
    )
  })

  it('sorts stops by position regardless of list order', () => {
    expect(
      gradientCss(
        config({ stops: [stop('a', '#111111', 80), stop('b', '#222222', 20)] }),
      ),
    ).toBe('linear-gradient(135deg, #222222 20%, #111111 80%)')
  })

  it('renders radial gradients with shape and center', () => {
    expect(
      gradientCss(
        config({
          type: 'radial',
          shape: 'ellipse',
          position: { x: 20, y: 80 },
        }),
      ),
    ).toBe('radial-gradient(ellipse at 20% 80%, #ff9a9e 0%, #fad0c4 100%)')
  })

  it('renders conic gradients with a from-angle', () => {
    expect(gradientCss(config({ type: 'conic', angle: 45 }))).toBe(
      'conic-gradient(from 45deg, #ff9a9e 0%, #fad0c4 100%)',
    )
  })
})

describe('normalizeHex', () => {
  it('accepts and lowercases 6-digit hex', () => {
    expect(normalizeHex('#FAd0C4')).toBe('#fad0c4')
  })

  it('expands 3-digit hex', () => {
    expect(normalizeHex('#AbC')).toBe('#aabbcc')
  })

  it('rejects invalid colors', () => {
    expect(normalizeHex('nope')).toBeNull()
    expect(normalizeHex('#12345')).toBeNull()
    expect(normalizeHex('')).toBeNull()
  })
})

describe('randomGradient', () => {
  it('produces a valid, renderable config', () => {
    for (let i = 0; i < 20; i++) {
      const random = randomGradient()
      expect(random.stops.length).toBeGreaterThanOrEqual(2)
      expect(random.stops.length).toBeLessThanOrEqual(4)
      for (const s of random.stops) {
        expect(s.color).toMatch(/^#[0-9a-f]{6}$/)
        expect(s.position).toBeGreaterThanOrEqual(0)
        expect(s.position).toBeLessThanOrEqual(100)
      }
      expect(gradientCss(random)).toMatch(/^(linear|radial|conic)-gradient\(/)
    }
  })

  it('gives each stop a unique id', () => {
    const random = randomGradient()
    const ids = new Set(random.stops.map((s) => s.id))
    expect(ids.size).toBe(random.stops.length)
  })
})

describe('presets', () => {
  it('all presets produce gradient CSS', () => {
    for (const preset of GRADIENT_PRESETS) {
      expect(gradientCss(preset.config)).toMatch(/gradient\(/)
      expect(preset.config.stops.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('makeStop creates distinct ids', () => {
    const a = makeStop('#ffffff', 0)
    const b = makeStop('#000000', 100)
    expect(a.id).not.toBe(b.id)
  })
})
