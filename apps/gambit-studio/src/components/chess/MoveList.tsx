import type { SolutionStep } from '../../lib/chessUtils'

interface MoveListProps {
  steps: SolutionStep[]
  /** Ply currently displayed on the board (0 = start position). */
  currentPly: number
  onSelectPly: (ply: number) => void
}

export default function MoveList({ steps, currentPly, onSelectPly }: MoveListProps) {
  if (steps.length === 0) {
    return (
      <p className="rounded-lg bg-white/5 px-3 py-6 text-center text-sm text-slate-400 ring-1 ring-white/10">
        No moves yet — drag a piece on the board or add a move below.
      </p>
    )
  }
  const firstError = steps.find((step) => !step.ok)
  return (
    <div className="space-y-2">
      <ol className="flex flex-wrap gap-1.5" aria-label="Solution moves">
        {steps.map((step) => {
          const isCurrent = step.ok && step.index === currentPly - 1
          const isPlayed = step.ok && step.index < currentPly
          const label = step.ok ? `${step.index + 1}. ${step.san}` : `${step.index + 1}. ${step.input}`
          const className = step.ok
            ? isCurrent
              ? 'bg-indigo-500/80 text-white ring-1 ring-indigo-300'
              : isPlayed
                ? 'bg-indigo-500/15 text-indigo-100 ring-1 ring-indigo-400/30 hover:bg-indigo-500/25'
                : 'bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10'
            : 'bg-red-500/15 text-red-300 ring-1 ring-red-400/40 line-through decoration-red-400/70'
          return step.ok ? (
            <li key={step.index}>
              <button
                type="button"
                onClick={() => onSelectPly(step.index + 1)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`rounded-md px-2 py-1 font-mono text-sm tabular-nums transition-colors ${className}`}
              >
                {label}
              </button>
            </li>
          ) : (
            <li
              key={step.index}
              title={step.error}
              className={`cursor-not-allowed rounded-md px-2 py-1 font-mono text-sm tabular-nums ${className}`}
            >
              {label}
            </li>
          )
        })}
      </ol>
      {firstError && (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300 ring-1 ring-red-400/30">
          Move {firstError.index + 1} is illegal: {firstError.error}
        </p>
      )}
    </div>
  )
}
