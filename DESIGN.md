# TableTop — Design v0

Pass-free party games for a Pixel Fold lying flat on a restaurant table. 2–4 players, ages 9+.

## Goals
- Phone lies unfolded in the middle of the table; nobody picks it up or passes it.
- Each player sees their own info oriented toward their seat.
- Works fully offline (restaurant signal is unreliable).
- Games are quick to learn (<1 min), turn-based, single-tap friendly.
- Longer games auto-save and resume.
- Silent: the app never makes sound or vibrates.

## Non-goals (v1)
Online multiplayer, accounts, ads, AI opponents, trivia, hidden-information games.

## Platform
- **PWA**: TypeScript + Vite + Preact, `vite-plugin-pwa` for offline/install.
- **Hosting**: GitHub Pages (HTTPS, deploy via GitHub Actions on push to `main`).
- **Rendering**: Preact for shell UI; SVG for game boards.
- **Persistence**: `localStorage` (JSON-serialized game state).
- **Screen**: Screen Wake Lock API during games; fullscreen on game start.
- Target: Pixel Fold inner display (~7.6", ~2208×1840, near-square). Must also degrade sensibly on a normal phone/desktop for testing.

## Table Layout
```
          ┌──────── N strip ────────┐
          │                         │
    W     │                         │    E
  strip   │      square board       │  strip
          │   (no "up" direction)   │
          │        ↑ turn arrow      │
          │                         │
          └──────── S strip ────────┘
```
- **Board**: centered square, ~70% of the short side. Drawn rotationally neutral.
- **Player strips**: one per occupied edge, rotated 0/90/180/270° to face that seat. Shows name, color, score, and glows on that player's turn.
- **Turn indicator**: glowing bar along the board edge nearest the active player (a center arrow would cover pieces), plus the active strip highlight.
- **Menus**: each strip has a small menu button; the menu opens rotated toward that edge.
- **End of game**: each strip shows its result plus Rematch / Home, so anyone can tap. Rematch keeps players and options and rotates who goes first.
- **Home / Setup** screens use normal device orientation (whoever is setting up holds or faces the phone).
- **Turn order** goes clockwise around the table starting from Player 1.
- Unoccupied edges stay empty (board can grow slightly).

## Architecture
```
src/
  shell/        Home, PlayerSetup, ResumeList, GameHost, PlayerStrip, Menu
  core/         types, seat/rotation helpers, storage, wake lock
  games/
    tictactoe/  rules.ts, Board.tsx, index.ts
    dots/
    checkers/
    reversi/
```

### Game module contract
```ts
interface GameModule<S, M, O> {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  seatConstraint?: 'opposite';          // e.g. checkers
  defaultOptions: O;
  init(players: Player[], options: O): S;
  currentPlayer(state: S): number;
  legalMoves(state: S): M[];
  applyMove(state: S, move: M): S;      // pure
  result(state: S): Result | null;      // winner(s)/draw, null if ongoing
  scores?(state: S): number[];
  Board: ComponentType<BoardProps<S, M>>;
}
```
- Rules are pure and serializable → auto-save, undo, and resume are generic in `GameHost`.
- Saved game = `{ gameId, options, players, history: M[], state }`. Take-back = pop the current turn's moves from history and replay.

### Player / seat
```ts
type Edge = 'N' | 'E' | 'S' | 'W';
interface Player { name: string; color: string; edge: Edge; }
```
Rotation per edge: S=0°, W=90°, N=180°, E=270°.

## Interaction Rules
- Both input styles supported: drag-and-drop **and** tap-to-select / tap-to-place.
  - Drag: highlight the target cell under the piece; render the dragged piece offset above the finger so it isn't occluded.
  - Only one active pointer at a time; ignore extra touches during a drag (shared screen = multiple hands).
- Instant-commit allowed only where a move is a single unambiguous tap (tic-tac-toe cell, dots line).
- **Take-back**: a player may undo their own last move until the next player acts. Button lives on the mover's strip and disappears once the next move is made. No deeper rewind. Each take-back undoes one move; when a turn has several moves (dots and boxes bonus lines), repeated taps step back through them one at a time, but never past the start of that turn.
- Large touch targets (≥ 48dp), high-contrast palette, color + shape for player identity (colorblind-safe).
- **No sound or vibration, ever.** This is a design tenet: the app is used in restaurants, and a phone buzzing flat on a table is audible too. No audio, no sound effects, no haptics, no option to enable them. Use visual feedback only.

## v1 Games
| Game | Players | Seats | Notes |
|---|---|---|---|
| Tic-tac-toe | 2 | any | Variants: classic 3×3, 4×4 (4-in-a-row), Ultimate |
| Dots and boxes | 2–4 | any | Grid sizes 3×3 to 6×6 boxes; tap between two dots draws a line; extra turn on box completion |
| Checkers | 2 | opposite | American rules; forced capture toggle; multi-jump continues same turn (each hop is its own move, so take-back steps back per hop); crowning ends the turn; 40-move no-progress draw; board rotates so each player's home row faces them; tap or drag |
| Reversi | 2 | any | Standard 8×8; auto-pass when no legal move (skipped player's strip says so); show legal-move hints |

## Screens
1. **Home**: game grid + "Resume" list (saved games with players & last-played time).
2. **Setup**: pick player count, names/colors (remembered from last time), tap an edge to seat each player, game options.
3. **Game**: table layout above; end-of-game overlay rendered once per player strip (each facing its seat) with Rematch / Home.

## Milestones
1. Scaffold (Vite + Preact + PWA), GitHub Pages deploy, table layout with dummy board.
2. Tic-tac-toe (validates contract, seating, save/undo).
3. Dots and boxes (validates 3–4 players, scores).
4. Reversi, then Checkers.
5. Polish: wake lock, fullscreen, end-game overlays, remembered players.

## Open / Later
- Trivia (bundled offline bank) — v2.
- Simple AI opponent for odd player counts.
