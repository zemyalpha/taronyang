import { Chess } from 'chess.js'
import type { Square } from 'chess.js'
import {
  boardMapFromPlacement,
  countPieces,
  splitFen,
  withTurn,
} from './fenUtils'

export interface PositionValidation {
  valid: boolean
  errors: string[]
  warnings: string[]
}

/** Constructs a chess.js game from a FEN, or null when chess.js rejects it. */
export function parseGame(fen: string): Chess | null {
  try {
    return new Chess(fen)
  } catch {
    return null
  }
}

/**
 * Full authoring validation for a puzzle start position:
 * structural FEN parse, king counts, pawn placement, chess.js legality
 * and "side not to move must not be in check".
 */
export function validatePosition(fen: string): PositionValidation {
  const errors: string[] = []
  const warnings: string[] = []
  const parts = splitFen(fen)
  if (!parts) {
    return {
      valid: false,
      errors: ['FEN is malformed — expected 8 ranks of piece placement.'],
      warnings,
    }
  }
  const map = boardMapFromPlacement(parts.placement)
  if (!map) {
    return {
      valid: false,
      errors: ['Piece placement could not be parsed.'],
      warnings,
    }
  }
  const counts = countPieces(map)
  if (counts.whiteKing !== 1) {
    errors.push(`White must have exactly one king (found ${counts.whiteKing}).`)
  }
  if (counts.blackKing !== 1) {
    errors.push(`Black must have exactly one king (found ${counts.blackKing}).`)
  }
  if (counts.badPawns.length > 0) {
    errors.push(
      `Pawns cannot stand on the first or eighth rank (found on ${counts.badPawns.join(', ')}).`,
    )
  }
  const game = parseGame(fen)
  if (!game) {
    if (errors.length === 0) {
      errors.push(
        'chess.js rejected this FEN — check the castling, en passant and clock fields.',
      )
    }
    return { valid: false, errors, warnings }
  }
  const opponent: 'w' | 'b' = parts.turn === 'w' ? 'b' : 'w'
  const swapped = parseGame(withTurn(fen, opponent))
  if (swapped?.isCheck()) {
    const checkedSide = opponent === 'w' ? 'White' : 'Black'
    const mover = parts.turn === 'w' ? 'White' : 'Black'
    errors.push(
      `${checkedSide} is in check but it is ${mover} to move — fix the side to move.`,
    )
  }
  if (game.isCheckmate()) warnings.push('Position is already checkmate.')
  else if (game.isStalemate()) warnings.push('Position is already stalemate.')
  return { valid: errors.length === 0, errors, warnings }
}

export interface MoveAttempt {
  ok: boolean
  san?: string
  from?: Square
  to?: Square
  error?: string
}

const UCI_PATTERN = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i

/**
 * Applies a move to an existing game. Accepts SAN ("Nf3", "Ra8#"),
 * UCI-style strings ("e2e4", "e7e8q") and from/to objects.
 * The game is mutated only when the move is legal.
 */
export function applyMove(game: Chess, input: string): MoveAttempt {
  const text = input.trim()
  if (text === '') return { ok: false, error: 'Empty move.' }
  try {
    const move = game.move(text)
    if (!move) return { ok: false, error: `Illegal move: ${text}` }
    return { ok: true, san: move.san, from: move.from, to: move.to }
  } catch (error) {
    const uci = text.match(UCI_PATTERN)
    if (uci) {
      const from = uci[1].toLowerCase() as Square
      const to = uci[2].toLowerCase() as Square
      const promotion = uci[3]?.toLowerCase()
      try {
        const move = promotion
          ? game.move({ from, to, promotion })
          : game.move({ from, to })
        if (move) return { ok: true, san: move.san, from: move.from, to: move.to }
      } catch {
        // fall through to the error report
      }
    }
    const message =
      error instanceof Error ? error.message : `Illegal move: ${text}`
    return {
      ok: false,
      error: message.length > 160 ? `${message.slice(0, 157)}...` : message,
    }
  }
}

export interface SolutionStep {
  index: number
  input: string
  ok: boolean
  san?: string
  from?: Square
  to?: Square
  fen?: string
  error?: string
}

export interface SolutionReplay {
  startValid: boolean
  steps: SolutionStep[]
  /** positions[0] is the start; positions[i] is the position after move i, while the line stays legal. */
  positions: string[]
  validPly: number
  check: boolean
  checkmate: boolean
  stalemate: boolean
  turn: 'w' | 'b' | null
  lastMove: { from: Square; to: Square } | null
}

export function replaySolution(startFen: string, moves: string[]): SolutionReplay {
  const game = parseGame(startFen)
  if (!game) {
    return {
      startValid: false,
      steps: moves.map((input, index) => ({
        index,
        input,
        ok: false,
        error: 'The start position is invalid — fix it first.',
      })),
      positions: [startFen],
      validPly: 0,
      check: false,
      checkmate: false,
      stalemate: false,
      turn: null,
      lastMove: null,
    }
  }
  const positions = [startFen]
  const steps: SolutionStep[] = []
  let lastMove: { from: Square; to: Square } | null = null
  let validPly = 0
  let failed = false
  for (let i = 0; i < moves.length; i++) {
    const input = moves[i] ?? ''
    if (failed) {
      steps.push({
        index: i,
        input,
        ok: false,
        error: 'Skipped: an earlier move is illegal.',
      })
      continue
    }
    const attempt = applyMove(game, input)
    if (attempt.ok) {
      steps.push({
        index: i,
        input,
        ok: true,
        san: attempt.san,
        from: attempt.from,
        to: attempt.to,
        fen: game.fen(),
      })
      positions.push(game.fen())
      lastMove = { from: attempt.from!, to: attempt.to! }
      validPly = i + 1
    } else {
      steps.push({
        index: i,
        input,
        ok: false,
        error: attempt.error ?? `Illegal move: ${input}`,
      })
      failed = true
    }
  }
  return {
    startValid: true,
    steps,
    positions,
    validPly,
    check: game.isCheck(),
    checkmate: game.isCheckmate(),
    stalemate: game.isStalemate(),
    turn: game.turn(),
    lastMove,
  }
}

export function findKing(game: Chess, color: 'w' | 'b'): Square | null {
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square
      }
    }
  }
  return null
}

export function describeStatus(game: Chess): string {
  const side = game.turn() === 'w' ? 'White' : 'Black'
  if (game.isCheckmate()) return `${side} to move — Checkmate`
  if (game.isStalemate()) return `${side} to move — Stalemate`
  if (game.isCheck()) return `${side} to move — Check`
  if (game.isDraw()) return `${side} to move — Draw`
  return `${side} to move`
}

/** Generates a PGN string for the puzzle line, or null if any move is illegal. */
export function pgnForSolution(startFen: string, moves: string[]): string | null {
  const game = parseGame(startFen)
  if (!game) return null
  for (const move of moves) {
    const attempt = applyMove(game, move)
    if (!attempt.ok) return null
  }
  return game.pgn()
}
