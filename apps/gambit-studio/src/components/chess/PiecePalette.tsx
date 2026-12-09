import type { BoardPiece } from '../../lib/fenUtils'

export type PaletteTool = BoardPiece | 'erase'

const WHITE_PIECES: { code: BoardPiece; glyph: string; label: string }[] = [
  { code: 'K', glyph: '\u2654\uFE0E', label: 'White king' },
  { code: 'Q', glyph: '\u2655\uFE0E', label: 'White queen' },
  { code: 'R', glyph: '\u2656\uFE0E', label: 'White rook' },
  { code: 'B', glyph: '\u2657\uFE0E', label: 'White bishop' },
  { code: 'N', glyph: '\u2658\uFE0E', label: 'White knight' },
  { code: 'P', glyph: '\u2659\uFE0E', label: 'White pawn' },
]

const BLACK_PIECES: { code: BoardPiece; glyph: string; label: string }[] = [
  { code: 'k', glyph: '\u265A\uFE0E', label: 'Black king' },
  { code: 'q', glyph: '\u265B\uFE0E', label: 'Black queen' },
  { code: 'r', glyph: '\u265C\uFE0E', label: 'Black rook' },
  { code: 'b', glyph: '\u265D\uFE0E', label: 'Black bishop' },
  { code: 'n', glyph: '\u265E\uFE0E', label: 'Black knight' },
  { code: 'p', glyph: '\u265F\uFE0E', label: 'Black pawn' },
]

function PaletteSquare({
  selected,
  glyph,
  label,
  onSelect,
  isWhite,
}: {
  selected: boolean
  glyph: string
  label: string
  onSelect: () => void
  isWhite: boolean
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      className={`flex h-11 w-11 items-center justify-center rounded-md text-3xl leading-none transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ${
        selected ? 'ring-2 ring-indigo-400' : 'ring-1 ring-black/30'
      }`}
      style={{ background: '#ebcdab' }}
    >
      <span
        aria-hidden
        style={{
          color: isWhite ? '#ffffff' : '#171717',
          textShadow: isWhite
            ? '0 1px 2px rgba(0,0,0,0.65), 0 0 1px rgba(0,0,0,0.9)'
            : '0 1px 1px rgba(255,255,255,0.3)',
        }}
      >
        {glyph}
      </span>
    </button>
  )
}

interface PiecePaletteProps {
  selected: PaletteTool | null
  onSelect: (tool: PaletteTool | null) => void
}

export default function PiecePalette({ selected, onSelect }: PiecePaletteProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="White pieces">
        {WHITE_PIECES.map((piece) => (
          <PaletteSquare
            key={piece.code}
            selected={selected === piece.code}
            glyph={piece.glyph}
            label={piece.label}
            isWhite
            onSelect={() => onSelect(selected === piece.code ? null : piece.code)}
          />
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Black pieces">
        {BLACK_PIECES.map((piece) => (
          <PaletteSquare
            key={piece.code}
            selected={selected === piece.code}
            glyph={piece.glyph}
            label={piece.label}
            isWhite={false}
            onSelect={() => onSelect(selected === piece.code ? null : piece.code)}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSelect(selected === 'erase' ? null : 'erase')}
          aria-pressed={selected === 'erase'}
          className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 ring-1 ring-white/10 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
            <path d="M7.6 3.3a1.2 1.2 0 0 1 1.7 0l4.4 4.4a1.2 1.2 0 0 1 0 1.7l-5.5 5.5H5.1a1.2 1.2 0 0 1-1.2-1.2v-3.1l3.7-3.7 2 2 1.2-1.2-2-2 0.8-0.8a1.2 1.2 0 0 1 0-.6z" />
          </svg>
          Eraser
        </button>
        <p className="text-right text-xs leading-snug text-slate-400">
          Click squares to place · right-click or drag off board to remove
        </p>
      </div>
    </div>
  )
}
