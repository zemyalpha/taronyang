# Gambit Studio

A standalone React SPA combining a **chess puzzle solver** and a **gradient
background generator**. Built with Vite + React + TypeScript + Tailwind CSS,
with no Astro islands — the app is fully self-contained and deploys to
Cloudflare Pages as static assets.

## Pages

| Route        | Purpose                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `/`          | Landing page with links to both tools.                                                                                             |
| `/solver`    | Chess puzzle solver: board editor, position validation, solution builder and step-through playback.                               |
| `/generator` | Gradient Lab: linear/radial/conic designer with live preview, copyable CSS and an app-wide themed background toggle.               |

### Chess Puzzle Solver

- **Board editor** — pick a piece from the palette and click squares to place
  it (click again to remove), drag pieces to rearrange, right-click or drag a
  piece off the board to delete it. Side-to-move, clear board and standard
  start are one click away; the FEN box accepts pasted FENs and completes
  missing fields.
- **Position validation** — structural FEN checks plus chess.js legality:
  exactly one king per side, no pawns on the first/eighth rank, and the side
  *not* to move must not be in check. Errors and warnings are shown live.
- **Solution builder** — add moves by dragging pieces on the board or by
  typing SAN (`Nf3`, `Ra8#`) or UCI (`e2e4`, `e7e8q`). Every move is validated
  against the position; illegal moves are flagged in red and playback stops
  at the first failure. Dragged pawn promotions auto-queen; under-promotions
  can be typed (`b8=N`).
- **Playback** — first / prev / next / last / autoplay with the current ply
  highlighted in the move list, last-move squares and check highlighted on
  the board.
- **Persistence & sharing** — the puzzle autosaves to `localStorage` and can
  be exported/imported as JSON or copied as FEN/PGN. Three verified mate
  presets ship built-in.

### Gradient Lab

- Linear (angle), radial (shape + center) and conic (from-angle) gradients.
- 2–8 color stops with color pickers, hex fields and position sliders.
- Live preview, one-click CSS copy, randomize and six presets.
- **Themed background mode** — apply the current gradient as the page
  background. The setting is persisted in `localStorage` and the Solver page
  picks it up (with a one-click reset).

## Development

```bash
npm install
npm run dev        # Vite dev server
npm run lint       # ESLint
npm run typecheck  # tsc -b
npm test           # Vitest (unit + component tests)
npm run build      # Production build -> dist/
npm run preview    # Serve the production build locally
```

## Architecture

```
src/
├── App.tsx                  # Routes + background context provider
├── main.tsx                 # Entry (BrowserRouter)
├── components/
│   ├── Layout.tsx           # Header/nav/footer + background layer
│   ├── CopyButton.tsx
│   └── chess/               # PiecePalette, MoveList
├── context/                 # BackgroundContext (page theming)
├── hooks/                   # useElementWidth (responsive board)
├── lib/
│   ├── fenUtils.ts          # Pure FEN parsing/board-map helpers
│   ├── chessUtils.ts        # chess.js-backed validation, replay, PGN
│   ├── boardPosition.ts     # FEN map -> react-chessboard position
│   ├── gradient.ts          # Gradient model, CSS generation, presets
│   ├── presets.ts           # Verified mate puzzles
│   └── storage.ts           # localStorage helpers
└── pages/                   # Home, Solver, Generator
tests/                       # Vitest unit + component suites
```

All game rules come from [chess.js](https://github.com/jhlywa/chess.js) and
the board rendering from [react-chessboard](https://github.com/Clariity/react-chessboard).

## Deploying to Cloudflare Pages

The build outputs a fully static `dist/` directory.

1. **Git integration** — connect the repo in the Cloudflare dashboard and set:
   - Build command: `npm run build`
   - Build output directory: `apps/gambit-studio/dist` (or the repo-relative
     path configured for this app)
2. **Wrangler CLI**:

   ```bash
   npm run build
   npx wrangler pages deploy dist --project-name gambit-studio
   ```

   `wrangler.toml` already declares `pages_build_output_dir = "dist"`.

Client-side routing needs the SPA fallback, which `public/_redirects`
(`/* /index.html 200`) provides — it is copied into `dist/` at build time.
