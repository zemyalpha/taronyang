import type { BoardMap } from './fenUtils'

/** Piece codes used by react-chessboard (color letter + piece type). */
export type RcbPiece =
  | 'wP' | 'wN' | 'wR' | 'wB' | 'wQ' | 'wK'
  | 'bP' | 'bN' | 'bR' | 'bB' | 'bQ' | 'bK'

export type BoardPosition = Partial<Record<string, RcbPiece>>

const PIECE_TYPE: Record<string, RcbPiece> = {
  P: 'wP', N: 'wN', R: 'wR', B: 'wB', Q: 'wQ', K: 'wK',
  p: 'bP', n: 'bN', r: 'bR', b: 'bB', q: 'bQ', k: 'bK',
}

/** Converts a FEN-style board map into a react-chessboard position object. */
export function toBoardPosition(map: BoardMap): BoardPosition {
  const out: BoardPosition = {}
  for (const [square, piece] of Object.entries(map)) {
    out[square] = PIECE_TYPE[piece]
  }
  return out
}
