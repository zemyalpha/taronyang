import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useBackground } from '../context/BackgroundContext'

function TabLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40'
            : 'text-slate-300 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      {children}
    </NavLink>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { backgroundCss } = useBackground()
  return (
    <div className="flex min-h-screen flex-col">
      <div
        aria-hidden
        className="fixed inset-0 -z-10 bg-slate-950"
        style={{ background: backgroundCss }}
      />
      <header className="border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="text-3xl leading-none text-indigo-300"
              style={{ textShadow: '0 2px 8px rgba(99, 102, 241, 0.6)' }}
            >
              {'\u265E\uFE0E'}
            </span>
            <span className="text-lg font-bold tracking-tight text-white">
              Gambit Studio
            </span>
          </NavLink>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            <TabLink to="/solver">Puzzle Solver</TabLink>
            <TabLink to="/generator">Gradient Lab</TabLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        Gambit Studio · React + Vite SPA · deployable on Cloudflare Pages
      </footer>
    </div>
  )
}
