import { describe, expect, it } from 'vitest'
import {
  START_FEN,
  boardMapFromFen,
  boardMapFromPlacement,
  countPieces,
  fenFromBoardMap,
  joinFen,
  placementFromBoardMap,
  replacePlacement,
  splitFen,
  toggleTurn,
  withTurn,
} from '../src/lib/fenUtils'

describe('fenUtils', () => {
  it('parses the standard starting FEN', () => {
    const map = boardMapFromFen(START_FEN)
    expect(map).not.toBeNull()
    expect(Object.keys(map ?? {})).toHaveLength(32)
    expect(map?.e2).toBe('P')
    expect(map?.e7).toBe('p')
    expect(map?.a8).toBe('r')
    expect(map?.e1).toBe('K')
  })

  it('round-trips board maps through placement', () => {
    const map = boardMapFromFen(START_FEN)!
    const placement = placementFromBoardMap(map)
    expect(placement).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')
    expect(boardMapFromPlacement(placement!)).toEqual(map)
  })

  it('builds a full FEN with meta fields', () => {
    const fen = fenFromBoardMap(
      { e1: 'K', e8: 'k' },
      { turn: 'b', castling: 'KQ', ep: 'e3', fullmove: '42' },
    )
    expect(fen).toBe('4k3/8/8/8/8/8/8/4K3 b KQ e3 0 42')
  })

  it('replacePlacement keeps meta fields but swaps pieces', () => {
    const next = replacePlacement(START_FEN, { e1: 'K', e8: 'k' })
    expect(next).toBe('4k3/8/8/8/8/8/8/4K3 w KQkq - 0 1')
  })

  it('completes missing FEN tail fields with defaults', () => {
    const parts = splitFen('4k3/8/8/8/8/8/8/4K3')
    expect(parts).not.toBeNull()
    expect(joinFen(parts!)).toBe('4k3/8/8/8/8/8/8/4K3 w - - 0 1')
  })

  it('rejects malformed placements', () => {
    expect(boardMapFromPlacement('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP')).toBeNull()
    expect(boardMapFromPlacement('9/8/8/8/8/8/8/8')).toBeNull()
    expect(boardMapFromPlacement('x8/8/8/8/8/8/8/8')).toBeNull()
    expect(boardMapFromPlacement('7x/8/8/8/8/8/8/8')).toBeNull()
    expect(splitFen('not a fen')).toBeNull()
    expect(splitFen('8/8/8/8/8/8/8/8 x - - 0 1')?.turn).toBeUndefined()
  })

  it('counts kings and detects misplaced pawns', () => {
    const counts = countPieces({ e1: 'K', h8: 'p', a1: 'P', g1: 'K' })
    expect(counts.whiteKing).toBe(2)
    expect(counts.blackKing).toBe(0)
    expect(counts.badPawns).toEqual(['h8', 'a1'])
  })

  it('toggles and sets the side to move', () => {
    expect(toggleTurn(START_FEN).split(' ')[1]).toBe('b')
    expect(withTurn(START_FEN, 'b').split(' ')[1]).toBe('b')
    expect(withTurn(START_FEN, 'w').split(' ')[1]).toBe('w')
  })
})
