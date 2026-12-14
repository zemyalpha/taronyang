export type BoardPiece =
  | 'K'
  | 'Q'
  | 'R'
  | 'B'
  | 'N'
  | 'P'
  | 'k'
  | 'q'
  | 'r'
  | 'b'
  | 'n'
  | 'p'

export interface BoardMap {
  [square: string]: BoardPiece
}

export interface FenParts {
  placement: string
  turn: 'w' | 'b'
  castling: string
  ep: string
  halfmove: string
  fullmove: string
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

export const PIECE_CODES: BoardPiece[] = [
  'K', 'Q', 'R', 'B', 'N', 'P',
  'k', 'q', 'r', 'b', 'n', 'p',
]

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1'

const PLACEMENT_CHARS = /^[pnbrqkPNBRQK1-8/]+$/

/**
 * Splits a FEN into its six fields, completing missing tail fields with
 * sensible defaults so a bare piece-placement string is still usable while
 * authoring a position.
 */
export function splitFen(fen: string): FenParts | null {
  const parts = fen.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  const [placement, turn = 'w', castling = '-', ep = '-', halfmove = '0', fullmove = '1'] = parts
  if (!PLACEMENT_CHARS.test(placement)) return null
  if (placement.split('/').length !== 8) return null
  if (turn !== 'w' && turn !== 'b') return null
  return { placement, turn, castling, ep, halfmove, fullmove }
}

export function joinFen(parts: FenParts): string {
  return [
    parts.placement,
    parts.turn,
    parts.castling,
    parts.ep,
    parts.halfmove,
    parts.fullmove,
  ].join(' ')
}

export function boardMapFromPlacement(placement: string): BoardMap | null {
  const rows = placement.split('/')
  if (rows.length !== 8) return null
  const map: BoardMap = {}
  for (let i = 0; i < 8; i++) {
    const rank = 8 - i
    let file = 0
    for (const ch of rows[i]) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch)
        continue
      }
      if (!/[pnbrqkPNBRQK]/.test(ch)) return null
      if (file > 7) return null
      map[`${FILES[file]}${rank}`] = ch as BoardPiece
      file++
    }
    if (file !== 8) return null
  }
  return map
}

export function placementFromBoardMap(map: BoardMap): string | null {
  const rows: string[] = []
  for (let rank = 8; rank >= 1; rank--) {
    let row = ''
    let empty = 0
    for (const file of FILES) {
      const piece = map[`${file}${rank}`]
      if (piece) {
        if (empty > 0) {
          row += String(empty)
          empty = 0
        }
        row += piece
      } else {
        empty++
      }
    }
    if (empty > 0) row += String(empty)
    rows.push(row)
  }
  return rows.join('/')
}

export function boardMapFromFen(fen: string): BoardMap | null {
  const parts = splitFen(fen)
  if (!parts) return null
  return boardMapFromPlacement(parts.placement)
}

export interface FenMeta {
  turn?: 'w' | 'b'
  castling?: string
  ep?: string
  halfmove?: string
  fullmove?: string
}

export function fenFromBoardMap(map: BoardMap, meta?: FenMeta): string | null {
  const placement = placementFromBoardMap(map)
  if (placement === null) return null
  return joinFen({
    placement,
    turn: meta?.turn ?? 'w',
    castling: meta?.castling ?? '-',
    ep: meta?.ep ?? '-',
    halfmove: meta?.halfmove ?? '0',
    fullmove: meta?.fullmove ?? '1',
  })
}

/** Replaces only the piece placement of a FEN, keeping all other fields. */
export function replacePlacement(fen: string, map: BoardMap): string | null {
  const parts = splitFen(fen)
  if (!parts) return null
  const placement = placementFromBoardMap(map)
  if (placement === null) return null
  return joinFen({ ...parts, placement })
}

export function withTurn(fen: string, turn: 'w' | 'b'): string {
  const parts = splitFen(fen)
  if (!parts) return fen
  return joinFen({ ...parts, turn })
}

export function toggleTurn(fen: string): string {
  const parts = splitFen(fen)
  if (!parts) return fen
  return joinFen({ ...parts, turn: parts.turn === 'w' ? 'b' : 'w' })
}

export interface PieceCount {
  whiteKing: number
  blackKing: number
  badPawns: string[]
}

export function countPieces(map: BoardMap): PieceCount {
  let whiteKing = 0
  let blackKing = 0
  const badPawns: string[] = []
  for (const [square, piece] of Object.entries(map)) {
    if (piece === 'K') whiteKing++
    else if (piece === 'k') blackKing++
    else if (piece === 'P' || piece === 'p') {
      const rank = Number(square[1])
      if (rank === 1 || rank === 8) badPawns.push(square)
    }
  }
  return { whiteKing, blackKing, badPawns }
}
