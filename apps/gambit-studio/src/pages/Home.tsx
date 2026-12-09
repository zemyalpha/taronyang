import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useBackground } from '../context/BackgroundContext'
import { DEFAULT_DARK_BG } from '../lib/gradient'

interface ToolCardProps {
  to: string
  title: string
  tagline: string
  points: string[]
  icon: ReactNode
}

function ToolCard({ to, title, tagline, points, icon }: ToolCardProps) {
  return (
    <Link
      to={to}
      className="group block rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:bg-slate-900/80 hover:ring-indigo-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
    >
      <div className="flex items-center gap-4">
        {icon}
        <div>
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <p className="text-sm text-slate-400">{tagline}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5 text-sm text-slate-300">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2">
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
            {point}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm font-semibold text-indigo-300 transition-colors group-hover:text-indigo-200">
        Open {title} →
      </p>
    </Link>
  )
}

const ChessIcon = (
  <span
    aria-hidden
    className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/30 to-emerald-500/20 text-4xl leading-none text-indigo-200 ring-1 ring-white/10"
  >
    {'\u265E\uFE0E'}
  </span>
)

const GradientIcon = (
  <span
    aria-hidden
    className="h-14 w-14 rounded-xl ring-1 ring-white/10"
    style={{
      background: 'linear-gradient(135deg, #667eea, #764ba2, #f6d365)',
    }}
  />
)

export default function Home() {
  const { setBackgroundCss } = useBackground()
  useEffect(() => {
    setBackgroundCss(DEFAULT_DARK_BG)
  }, [setBackgroundCss])

  return (
    <div>
      <section
        className="hero-gradient relative overflow-hidden rounded-3xl p-8 ring-1 ring-white/10 sm:p-12"
        style={{
          backgroundImage:
            'linear-gradient(120deg, #1e1b4b 0%, #0f172a 25%, #134e4a 50%, #312e81 75%, #1e1b4b 100%)',
        }}
      >
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Gambit Studio
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-300">
          Solve chess puzzles move by move and design themed gradient
          backgrounds — two focused tools in one fast React SPA.
        </p>
      </section>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <ToolCard
          to="/solver"
          title="Chess Puzzle Solver"
          tagline="Author and replay puzzle lines with full legality checks."
          icon={ChessIcon}
          points={[
            'Interactive board editor — place, drag and remove pieces',
            'Position validation with chess.js (kings, checks, FEN)',
            'Build a solution by dragging or typing SAN/UCI moves',
            'Step, autoplay and inspect every ply of the line',
            'Export puzzles as JSON or PGN',
          ]}
        />
        <ToolCard
          to="/generator"
          title="Gradient Lab"
          tagline="Craft themed backgrounds and copy production-ready CSS."
          icon={GradientIcon}
          points={[
            'Linear, radial and conic gradients',
            'Color stops with positions, presets and randomize',
            'Live preview with copyable CSS output',
            'Apply your gradient as the app-wide themed background',
          ]}
        />
      </div>

      <p className="mt-10 text-center text-xs text-slate-500">
        Built with React, Vite and Tailwind CSS · client-side routing · deployable on
        Cloudflare Pages
      </p>
    </div>
  )
}
