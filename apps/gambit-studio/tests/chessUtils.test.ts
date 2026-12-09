import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
  applyMove,
  describeStatus,
  findKing,
  parseGame,
  pgnForSolution,
  replaySolution,
  validatePosition,
} from '../src/lib/chessUtils'
import { START_FEN } from '../src/lib/fenUtils'
import { PUZZLE_PRESETS } from '../src/lib/presets'

describe('parseGame', () => {
  it('accepts valid FENs', () => {
    expect(parseGame(START_FEN)).not.toBeNull()
    expect(parseGame('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).not.toBeNull()
  })

  it('rejects invalid FENs without throwing', () => {
    expect(parseGame('not a fen')).toBeNull()
    expect(parseGame('8/8/8/8/8/8/8/8 w - - 0 1')).toBeNull()
  })
})

describe('validatePosition', () => {
  it('passes for the standard start', () => {
    const result = validatePosition(START_FEN)
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('flags missing kings', () => {
    const result = validatePosition('8/8/8/8/8/8/8/R6K w - - 0 1')
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toMatch(/black/i)
    expect(result.errors.join(' ')).toMatch(/king/i)
  })

  it('flags pawns on the back ranks', () => {
    const result = validatePosition('P3k3/8/8/8/8/8/8/4K3 w - - 0 1')
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toMatch(/first or eighth rank/)
  })

  it('flags a position where the side not to move is in check', () => {
    const result = validatePosition('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1')
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toMatch(/check/)
  })

  it('warns when the position is already decisive', () => {
    // Final position of the back-rank mate: black to move, already mated.
    const result = validatePosition('R5k1/5ppp/8/8/8/8/8/7K b - - 0 1')
    expect(result.valid).toBe(true)
    expect(result.warnings.join(' ')).toMatch(/[Cc]heckmate/)
  })
})

describe('applyMove', () => {
  it('applies SAN moves', () => {
    const game = new Chess()
    const attempt = applyMove(game, 'Nf3')
    expect(attempt.ok).toBe(true)
    expect(attempt.san).toBe('Nf3')
    expect(game.fen().split(' ')[0]).toBe('rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R')
  })

  it('applies UCI-style moves and normalizes to SAN', () => {
    const game = new Chess()
    const attempt = applyMove(game, 'e2e4')
    expect(attempt.ok).toBe(true)
    expect(attempt.san).toBe('e4')
  })

  it('applies under-promotions', () => {
    const game = new Chess('8/P6k/8/8/8/8/8/K7 w - - 0 1')
    const attempt = applyMove(game, 'a7a8n')
    expect(attempt.ok).toBe(true)
    expect(attempt.san).toBe('a8=N')
  })

  it('rejects illegal and malformed moves without mutating the game', () => {
    const game = new Chess()
    const before = game.fen()
    expect(applyMove(game, 'banana').ok).toBe(false)
    expect(applyMove(game, 'e2e5').ok).toBe(false)
    expect(applyMove(game, '').ok).toBe(false)
    expect(game.fen()).toBe(before)
  })
})

describe('replaySolution', () => {
  it('replays a legal mate-in-one line', () => {
    const replay = replaySolution('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', ['Ra8#'])
    expect(replay.startValid).toBe(true)
    expect(replay.validPly).toBe(1)
    expect(replay.steps[0].san).toBe('Ra8#')
    expect(replay.positions).toHaveLength(2)
    expect(replay.checkmate).toBe(true)
    expect(replay.lastMove).toEqual({ from: 'a1', to: 'a8' })
  })

  it('marks the first illegal move and stops extending positions', () => {
    const replay = replaySolution(START_FEN, ['e4', 'e5', 'Ra3', 'Ra3'])
    expect(replay.validPly).toBe(2)
    expect(replay.steps[2].ok).toBe(false)
    expect(replay.steps[3].ok).toBe(false)
    expect(replay.steps[3].error).toMatch(/[Ss]kipped/)
    expect(replay.positions).toHaveLength(3)
  })

  it('reports an invalid start position', () => {
    const replay = replaySolution('8/8/8/8/8/8/8/8 w - - 0 1', ['e4'])
    expect(replay.startValid).toBe(false)
    expect(replay.validPly).toBe(0)
    expect(replay.steps[0].ok).toBe(false)
    expect(replay.positions).toEqual(['8/8/8/8/8/8/8/8 w - - 0 1'])
  })

  it('validates every bundled puzzle preset line', () => {
    for (const preset of PUZZLE_PRESETS) {
      const replay = replaySolution(preset.fen, preset.moves)
      expect(replay.startValid, preset.id).toBe(true)
      expect(replay.validPly, preset.id).toBe(preset.moves.length)
      expect(replay.steps.every((step) => step.ok), preset.id).toBe(true)
      expect(replay.checkmate, `${preset.id} must end in mate`).toBe(true)
    }
  })
})

describe('helpers', () => {
  it('finds kings', () => {
    const game = new Chess()
    expect(findKing(game, 'w')).toBe('e1')
    expect(findKing(game, 'b')).toBe('e8')
  })

  it('describes status', () => {
    const game = new Chess('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1')
    game.move('Ra8#')
    expect(describeStatus(game)).toMatch(/Checkmate/)
    expect(describeStatus(new Chess())).toBe('White to move')
  })

  it('generates PGN for a legal line and refuses illegal lines', () => {
    expect(pgnForSolution(START_FEN, ['e4', 'e5'])).toMatch(/e4 e5/)
    expect(pgnForSolution(START_FEN, ['e4', 'banana'])).toBeNull()
    expect(pgnForSolution('8/8/8/8/8/8/8/8 w - - 0 1', ['e4'])).toBeNull()
  })
})
