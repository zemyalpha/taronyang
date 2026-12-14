import { useEffect, useMemo, useState } from 'react'
import type { ComponentProps } from 'react'
import { Chessboard } from 'react-chessboard'
import PiecePalette from '../components/chess/PiecePalette'
import type { PaletteTool } from '../components/chess/PiecePalette'
import MoveList from '../components/chess/MoveList'
import CopyButton from '../components/CopyButton'
import { useBackground } from '../context/BackgroundContext'
import { useElementWidth } from '../hooks/useElementWidth'
import {
  START_FEN,
  boardMapFromFen,
  boardMapFromPlacement,
  joinFen,
  replacePlacement,
  splitFen,
  withTurn,
} from '../lib/fenUtils'
import type { BoardMap } from '../lib/fenUtils'
import {
  applyMove,
  describeStatus,
  findKing,
  parseGame,
  pgnForSolution,
  replaySolution,
  validatePosition,
} from '../lib/chessUtils'
import { toBoardPosition } from '../lib/boardPosition'
import { PUZZLE_PRESETS } from '../lib/presets'
import {
  DEFAULT_DARK_BG,
  clearPageBackground,
  loadPageBackground,
} from '../lib/gradient'
import { loadJSON, saveJSON } from '../lib/storage'

type Tab = 'position' | 'solution'

type ChessboardProps = ComponentProps<typeof Chessboard>

interface StoredPuzzle {
  fen?: unknown
  moves?: unknown
}

function loadStoredPuzzle(): { fen: string; moves: string[] } | null {
  const data = loadJSON<StoredPuzzle>('puzzle')
  if (!data || typeof data.fen !== 'string' || !Array.isArray(data.moves)) return null
  if (!splitFen(data.fen)) return null
  return { fen: data.fen, moves: data.moves.map((move) => String(move)) }
}

const buttonBase =
  'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-40'
const buttonGhost = `${buttonBase} bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10`
const buttonPrimary = `${buttonBase} bg-indigo-500 text-white hover:bg-indigo-400`

export default function Solver() {
  const { setBackgroundCss } = useBackground()
  const [themedBackground, setThemedBackground] = useState<string | null>(() =>
    loadPageBackground(),
  )

  const [initial] = useState(loadStoredPuzzle)
  const [startFen, setStartFen] = useState(initial?.fen ?? START_FEN)
  const [moves, setMoves] = useState<string[]>(initial?.moves ?? [])
  const [ply, setPly] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [tab, setTab] = useState<Tab>('position')
  const [selectedTool, setSelectedTool] = useState<PaletteTool | null>('P')
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')

  const [fenText, setFenText] = useState(startFen)
  const [fenTextError, setFenTextError] = useState<string | null>(null)
  const [moveInput, setMoveInput] = useState('')
  const [moveInputError, setMoveInputError] = useState<string | null>(null)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)

  // --- Derived state ---

  const replay = useMemo(() => replaySolution(startFen, moves), [startFen, moves])
  const shownPly = Math.min(ply, replay.validPly)
  const currentFen =
    tab === 'solution' ? (replay.positions[shownPly] ?? startFen) : startFen
  const currentGame = useMemo(() => parseGame(currentFen), [currentFen])
  const validation = useMemo(() => validatePosition(startFen), [startFen])
  const pgn = useMemo(() => pgnForSolution(startFen, moves), [startFen, moves])
  const puzzleJson = useMemo(
    () =>
      JSON.stringify(
        { type: 'chess-puzzle', version: 1, fen: startFen, solution: moves },
        null,
        2,
      ),
    [startFen, moves],
  )

  const statusText = currentGame
    ? describeStatus(currentGame)
    : 'Position invalid — see errors in the Position tab'

  // --- Effects ---

  useEffect(() => {
    setBackgroundCss(themedBackground ?? DEFAULT_DARK_BG)
  }, [themedBackground, setBackgroundCss])

  useEffect(() => {
    saveJSON('puzzle', { fen: startFen, moves })
  }, [startFen, moves])

  useEffect(() => {
    setFenText(startFen)
  }, [startFen])

  useEffect(() => {
    if (ply > replay.validPly) setPly(replay.validPly)
  }, [ply, replay.validPly])

  useEffect(() => {
    if (!playing) return
    if (shownPly >= replay.validPly) {
      setPlaying(false)
      return
    }
    const id = window.setInterval(() => {
      setPly((p) => Math.min(p + 1, replay.validPly))
    }, 1100)
    return () => window.clearInterval(id)
  }, [playing, shownPly, replay.validPly])

  // --- Board helpers ---

  const [boardWrapRef, measuredWidth] = useElementWidth<HTMLDivElement>()
  const boardWidth = Math.round(Math.min(measuredWidth > 100 ? measuredWidth : 560, 640))

  const boardMap = useMemo(
    () => boardMapFromFen(currentFen),
    [currentFen],
  )
  const boardPosition = useMemo(
    () => (boardMap ? toBoardPosition(boardMap) : {}),
    [boardMap],
  )

  const squareStyles = useMemo(() => {
    const styles: Record<string, { boxShadow: string }> = {}
    if (tab === 'solution') {
      const step = shownPly > 0 ? replay.steps[shownPly - 1] : null
      if (step?.ok && step.from && step.to) {
        styles[step.from] = { boxShadow: 'inset 0 0 0 4px rgba(129, 140, 248, 0.75)' }
        styles[step.to] = { boxShadow: 'inset 0 0 0 4px rgba(129, 140, 248, 0.75)' }
      }
      if (currentGame?.isCheck()) {
        const kingSquare = findKing(currentGame, currentGame.turn())
        if (kingSquare) {
          styles[kingSquare] = { boxShadow: 'inset 0 0 0 4px rgba(248, 113, 113, 0.85)' }
        }
      }
    }
    return styles
  }, [tab, shownPly, replay.steps, currentGame])

  function editStartMap(updater: (map: BoardMap) => BoardMap): boolean {
    const map = boardMapFromFen(startFen)
    if (!map) return false
    const next = replacePlacement(startFen, updater(map))
    if (!next) return false
    setStartFen(next)
    setPly(0)
    return true
  }

  function handleSquareClick(square: string): void {
    if (tab !== 'position') return
    editStartMap((map) => {
      const next = { ...map }
      if (selectedTool === 'erase') {
        delete next[square]
      } else if (selectedTool) {
        if (next[square] === selectedTool) delete next[square]
        else next[square] = selectedTool
      } else if (next[square]) {
        delete next[square]
      }
      return next
    })
  }

  function handleSquareRightClick(square: string): void {
    if (tab !== 'position') return
    editStartMap((map) => {
      const next = { ...map }
      delete next[square]
      return next
    })
  }

  function handlePieceDropOffBoard(source: string): void {
    if (tab !== 'position') return
    editStartMap((map) => {
      const next = { ...map }
      delete next[source]
      return next
    })
  }

  function handlePieceDrop(source: string, target: string, piece: string): boolean {
    if (tab === 'position') {
      return editStartMap((map) => {
        const moving = map[source]
        if (!moving) return map
        const next = { ...map }
        delete next[source]
        next[target] = moving
        return next
      })
    }
    const baseFen = replay.positions[shownPly]
    if (!baseFen) return false
    const game = parseGame(baseFen)
    if (!game) return false
    const isPawn = piece.length === 2 && piece[1] === 'P'
    const promoRank = target[1] === '8' || target[1] === '1'
    const suffix = isPawn && promoRank ? 'q' : ''
    const attempt = applyMove(game, `${source}${target}${suffix}`)
    if (!attempt.ok || !attempt.san) return false
    const san = attempt.san
    setMoves((prev) => [...prev.slice(0, shownPly), san])
    setPly(shownPly + 1)
    setMoveInputError(null)
    return true
  }

  // --- Position actions ---

  function setSideToMove(turn: 'w' | 'b'): void {
    const next = withTurn(startFen, turn)
    if (!splitFen(next)) return
    setStartFen(next)
    setPly(0)
  }

  function clearBoard(): void {
    const next = replacePlacement(startFen, {})
    if (next) {
      setStartFen(next)
      setPly(0)
    }
  }

  function resetToStart(): void {
    setStartFen(START_FEN)
    setPly(0)
  }

  function applyFenText(): void {
    const parts = splitFen(fenText)
    if (!parts || !boardMapFromPlacement(parts.placement)) {
      setFenTextError(
        'FEN must contain 8 ranks of piece placement (e.g. "8/8/8/8/8/8/8/8 w - - 0 1").',
      )
      return
    }
    const completed = joinFen(parts)
    setStartFen(completed)
    setFenText(completed)
    setFenTextError(null)
    setPly(0)
  }

  // --- Solution actions ---

  function addMove(text: string): void {
    const baseFen = replay.positions[shownPly]
    if (!baseFen) return
    const game = parseGame(baseFen)
    if (!game) {
      setMoveInputError('The position is invalid — fix it in the Position tab.')
      return
    }
    const attempt = applyMove(game, text)
    if (!attempt.ok || !attempt.san) {
      setMoveInputError(attempt.error ?? 'Illegal move.')
      return
    }
    const san = attempt.san
    setMoveInputError(null)
    setMoveInput('')
    setMoves((prev) => [...prev.slice(0, shownPly), san])
    setPly(shownPly + 1)
  }

  function deleteLastMove(): void {
    setMoves((prev) => prev.slice(0, -1))
    setPly((p) => Math.min(p, Math.max(0, moves.length - 1)))
  }

  function clearSolution(): void {
    setMoves([])
    setPly(0)
    setPlaying(false)
  }

  function togglePlay(): void {
    if (playing) {
      setPlaying(false)
      return
    }
    if (shownPly >= replay.validPly) setPly(0)
    setPlaying(true)
  }

  function loadPreset(id: string): void {
    const preset = PUZZLE_PRESETS.find((p) => p.id === id)
    if (!preset) return
    setStartFen(preset.fen)
    setFenText(preset.fen)
    setMoves(preset.moves)
    setPly(0)
    setMoveInputError(null)
    setTab('solution')
    setPlaying(true)
  }

  function downloadPuzzle(): void {
    try {
      const blob = new Blob([puzzleJson], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'gambit-puzzle.json'
      anchor.click()
      URL.revokeObjectURL(url)
    } catch {
      // Download is unavailable in this environment — copying still works.
    }
  }

  function importPuzzle(): void {
    try {
      const data = JSON.parse(importText) as {
        fen?: unknown
        solution?: unknown
        moves?: unknown
      }
      const solution = data.solution ?? data.moves
      if (typeof data.fen !== 'string' || !Array.isArray(solution)) {
        throw new Error('Expected {"fen": "...", "solution": ["Ra8#"]}.')
      }
      const parts = splitFen(data.fen)
      if (!parts || !boardMapFromPlacement(parts.placement)) {
        throw new Error('The "fen" field is not a parseable FEN.')
      }
      const completed = joinFen(parts)
      setStartFen(completed)
      setFenText(completed)
      setMoves(solution.map((move) => String(move)))
      setPly(0)
      setImportError(null)
      setImportText('')
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Invalid JSON.')
    }
  }

  function resetThemedBackground(): void {
    clearPageBackground()
    setThemedBackground(null)
  }

  const parts = splitFen(startFen)

  // --- Render ---

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]">
      <section aria-label="Chess board">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Chess Puzzle Solver
          </h1>
          <div className="flex flex-wrap gap-1.5">
            {PUZZLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                onClick={() => loadPreset(preset.id)}
                className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/10 transition-colors hover:bg-indigo-500/20 hover:text-indigo-100"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div ref={boardWrapRef} className="w-full min-w-0 max-w-[640px]">
          <Chessboard
            id="gambit-board"
            position={boardPosition as ChessboardProps['position']}
            boardWidth={boardWidth}
            boardOrientation={orientation}
            animationDuration={220}
            areArrowsAllowed={false}
            autoPromoteToQueen
            customLightSquareStyle={{ backgroundColor: '#ebcdab' }}
            customDarkSquareStyle={{ backgroundColor: '#7c5539' }}
            customBoardStyle={{
              borderRadius: '10px',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
            }}
            customSquareStyles={squareStyles as ChessboardProps['customSquareStyles']}
            onSquareClick={handleSquareClick}
            onSquareRightClick={handleSquareRightClick}
            onPieceDrop={handlePieceDrop}
            onPieceDropOffBoard={handlePieceDropOffBoard}
            dropOffBoardAction={tab === 'position' ? 'trash' : 'snapback'}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="font-mono tabular-nums text-slate-300">
            {tab === 'solution' ? `Ply ${shownPly}/${replay.validPly}` : 'Board editor'}
          </span>
          <span
            className={
              currentGame && (currentGame.isCheckmate() || currentGame.isCheck())
                ? 'font-semibold text-amber-300'
                : 'text-slate-300'
            }
          >
            {statusText}
          </span>
          <span
            className={
              validation.valid
                ? 'rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30'
                : 'rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-300 ring-1 ring-red-400/30'
            }
            title={validation.errors.concat(validation.warnings).join('\n') || undefined}
          >
            {validation.valid ? 'Valid position' : `Invalid — ${validation.errors[0]}`}
          </span>
          {themedBackground && (
            <button
              type="button"
              onClick={resetThemedBackground}
              className="text-xs text-indigo-300 underline decoration-dotted hover:text-indigo-200"
            >
              Reset themed background
            </button>
          )}
        </div>
      </section>

      <aside className="space-y-4" aria-label="Puzzle controls">
        <div
          role="tablist"
          aria-label="Editor section"
          className="flex gap-1 rounded-xl bg-white/5 p-1 ring-1 ring-white/10"
        >
          <button
            role="tab"
            aria-selected={tab === 'position'}
            type="button"
            onClick={() => setTab('position')}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              tab === 'position'
                ? 'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/40'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            1 · Position
          </button>
          <button
            role="tab"
            aria-selected={tab === 'solution'}
            type="button"
            onClick={() => setTab('solution')}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              tab === 'solution'
                ? 'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/40'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            2 · Solution
          </button>
        </div>

        {tab === 'position' ? (
          <div className="space-y-5 rounded-2xl bg-slate-900/60 p-4 ring-1 ring-white/10 sm:p-5">
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Piece palette
              </h2>
              <PiecePalette selected={selectedTool} onSelect={setSelectedTool} />
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Side to move
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-pressed={parts?.turn === 'w'}
                  onClick={() => setSideToMove('w')}
                  className={`${buttonGhost} flex-1 ${parts?.turn === 'w' ? 'bg-indigo-500/25 text-indigo-100 ring-indigo-400/40' : ''}`}
                >
                  White
                </button>
                <button
                  type="button"
                  aria-pressed={parts?.turn === 'b'}
                  onClick={() => setSideToMove('b')}
                  className={`${buttonGhost} flex-1 ${parts?.turn === 'b' ? 'bg-indigo-500/25 text-indigo-100 ring-indigo-400/40' : ''}`}
                >
                  Black
                </button>
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Quick actions
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={clearBoard} className={buttonGhost}>
                  Clear board
                </button>
                <button type="button" onClick={resetToStart} className={buttonGhost}>
                  Starting position
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOrientation((o) => (o === 'white' ? 'black' : 'white'))
                  }
                  className={buttonGhost}
                >
                  Flip view
                </button>
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                FEN
              </h2>
              <label htmlFor="fen-input" className="sr-only">
                FEN string
              </label>
              <textarea
                id="fen-input"
                value={fenText}
                onChange={(e) => setFenText(e.target.value)}
                rows={2}
                spellCheck={false}
                className="w-full resize-none rounded-lg bg-slate-950/80 p-2.5 font-mono text-xs text-slate-200 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <div className="mt-2 flex items-center gap-2">
                <button type="button" onClick={applyFenText} className={buttonPrimary}>
                  Apply FEN
                </button>
                <CopyButton value={startFen} label="Copy FEN" />
              </div>
              {fenTextError && (
                <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300 ring-1 ring-red-400/30">
                  {fenTextError}
                </p>
              )}
              {validation.errors.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-red-300/90">
                  {validation.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              {validation.warnings.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-300/80">
                  {validation.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5 rounded-2xl bg-slate-900/60 p-4 ring-1 ring-white/10 sm:p-5">
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Playback
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPly(0)}
                  disabled={shownPly === 0}
                  className={buttonGhost}
                >
                  First
                </button>
                <button
                  type="button"
                  onClick={() => setPly((p) => Math.max(0, p - 1))}
                  disabled={shownPly === 0}
                  className={buttonGhost}
                >
                  Prev
                </button>
                <button type="button" onClick={togglePlay} className={buttonPrimary}>
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setPly((p) => Math.min(replay.validPly, p + 1))}
                  disabled={shownPly >= replay.validPly}
                  className={buttonGhost}
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setPly(replay.validPly)}
                  disabled={shownPly >= replay.validPly}
                  className={buttonGhost}
                >
                  Last
                </button>
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Solution line
              </h2>
              <MoveList
                steps={replay.steps}
                currentPly={shownPly}
                onSelectPly={setPly}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                addMove(moveInput)
              }}
            >
              <label
                htmlFor="move-input"
                className="mb-1 block text-sm font-semibold uppercase tracking-wide text-slate-400"
              >
                Add move
              </label>
              <div className="flex gap-2">
                <input
                  id="move-input"
                  value={moveInput}
                  onChange={(e) => setMoveInput(e.target.value)}
                  placeholder="Nf3 · e2e4 · Ra8#"
                  spellCheck={false}
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-lg bg-slate-950/80 px-3 py-2 font-mono text-sm text-slate-200 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button type="submit" className={buttonPrimary}>
                  Add
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                SAN or UCI accepted. Pawn drops auto-promote to queen; type
                e.g. <span className="font-mono">b8=N</span> for under-promotion.
              </p>
              {moveInputError && (
                <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300 ring-1 ring-red-400/30">
                  {moveInputError}
                </p>
              )}
            </form>

            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={deleteLastMove} className={buttonGhost}>
                Delete last
              </button>
              <button type="button" onClick={clearSolution} className={buttonGhost}>
                Clear solution
              </button>
            </div>

            <details className="rounded-xl bg-slate-950/50 ring-1 ring-white/10">
              <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-slate-300">
                Import / export puzzle
              </summary>
              <div className="space-y-3 px-4 pb-4">
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={downloadPuzzle} className={buttonGhost}>
                    Download JSON
                  </button>
                  <CopyButton value={puzzleJson} label="Copy JSON" />
                  {pgn && <CopyButton value={pgn} label="Copy PGN" />}
                </div>
                <label htmlFor="import-input" className="sr-only">
                  Puzzle JSON to import
                </label>
                <textarea
                  id="import-input"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={3}
                  spellCheck={false}
                  placeholder='{"fen": "...", "solution": ["Ra8#"]}'
                  className="w-full resize-none rounded-lg bg-slate-950/80 p-2.5 font-mono text-xs text-slate-200 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button type="button" onClick={importPuzzle} className={buttonGhost}>
                  Import puzzle
                </button>
                {importError && (
                  <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300 ring-1 ring-red-400/30">
                    {importError}
                  </p>
                )}
              </div>
            </details>
          </div>
        )}
      </aside>
    </div>
  )
}
