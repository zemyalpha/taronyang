export interface PuzzlePreset {
  id: string
  name: string
  description: string
  fen: string
  moves: string[]
}

/**
 * Hand-verified teaching puzzles. Each `moves` list is a single forced line
 * ending in mate; every entry is validated against chess.js in the test suite.
 */
export const PUZZLE_PRESETS: PuzzlePreset[] = [
  {
    id: 'back-rank-mate-1',
    name: 'Back-rank mate · M1',
    description: 'White to play. The back rank is wide open.',
    fen: '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1',
    moves: ['Ra8#'],
  },
  {
    id: 'queen-mate-1',
    name: 'Queen mate · M1',
    description: 'White to play. Deliver mate with the queen.',
    fen: '7k/6pp/8/8/8/8/8/3Q3K w - - 0 1',
    moves: ['Qd8#'],
  },
  {
    id: 'rook-ladder-mate-2',
    name: 'Rook ladder · M2',
    description: 'White to play. Cut off the seventh rank, then finish.',
    fen: '7k/8/8/8/8/8/1R6/R5K1 w - - 0 1',
    moves: ['Ra7', 'Kg8', 'Rb8#'],
  },
]
