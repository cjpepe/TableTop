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
  shell/        Home, Setup, Profiles, GameHost, Table, PlayerStrip, Menu, Tutorial, ErrorBoundary, Die
  core/         types (GameModule contract), seats, storage (all localStorage access), replay, random, profiles, device
  theme/        theme.json tokens + dev-only style editor
  games/
    index.ts    the GAMES registry
    games.test.ts  contract + random-playthrough tests run against every game
    <game>/     index.ts (module), rules.ts (pure), rules.test.ts, Board.tsx, board.css, tutorial.ts
```
`styles.css` holds only shared styles; each game's styles are in its own `board.css`, imported by its `index.ts`.

**Tests:** `npm test` (Vitest) runs on every deploy. `games.test.ts` plays every setup of every game to the end with random moves, so a new game is covered automatically; games that use `acceptsMove` must provide `sampleMoves` for it. `core/random.test.ts` pins the dice for a fixed seed.

**Saves and versions:** a save stores moves, not state, and replays them through the current rules (`core/replay.ts`). Options added later are filled from `defaultOptions`. When a rules change would make old saves replay differently (move format, dice, what a move does), bump the game's `version`; saves from another version are dropped from the Resume list. A crash while drawing a screen shows a "Back to home" screen instead of a blank page.

### Game module contract
The full, commented contract is `GameModule` in `src/core/types.ts`. Core fields:
```ts
interface GameModule<S, M, O> {
  id, name, description, tutorial;
  version?: number;                     // bump when old saves would replay differently
  minPlayers, maxPlayers;
  seatConstraint?: 'opposite';          // e.g. checkers
  defaultOptions: O;
  optionFields?: OptionField<O>[];      // keys/values type-checked against O
  init(players: Player[], options: O): S;
  currentPlayer(state: S): number;
  legalMoves(state: S): M[];
  acceptsMove?(state, move): boolean;   // free-form moves instead of legalMoves...
  sampleMoves?(state, rand): M[];       // ...plus some valid ones for the tests
  applyMove(state: S, move: M): S;      // pure
  result(state: S): Result | null;      // winner(s)/draw, null if ongoing
  scores?, playerStatus?, noTakeBack?, canUndo?, prepareOptions?, SetupExtra?;
  Board: ComponentType<BoardProps<S, M>>;
}
```
- Rules are pure and serializable → auto-save, undo, and resume are generic in `GameHost`.
- Saved game = `{ gameId, v, options, players, history: {p, m}[] }`. Take-back = pop the current turn's moves from history and replay.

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

## Mancala (Kalah)
2 players, opposite seats; board rotated so each player's row and store face them. 6 pits a side, 3–6 seeds per pit (4 standard). Tap one of your pits to sow counter-clockwise, skipping the opponent's store. Last seed in your store → go again. Last seed in an empty pit on your side with seeds opposite → capture both. Game ends when either row is empty; remaining seeds go to their row's owner. Pit counts face the row's owner; sown pits are highlighted.

## Farkle
2–4 players, play to 2,500 / 5,000 / 10,000. Common modern scoring (1 = 100, 5 = 50, three 1s = 1,000, three of a kind = 100 × face, 4/5/6 of a kind = 1,000/2,000/3,000, straight / three pairs / four + pair = 1,500, two triplets = 2,500). Final round: once someone reaches the target, everyone else gets one more turn. No get-on-board minimum, no three-farkle penalty.
- Dice tray and controls rotate to face the current player. Tap dice to set aside (selection score shown live), then **Roll N** or **Bank**. Hot dice → roll all six. Farkle → points lost, tap **Next player**. Scoring reference available in-game.
- Rolls are seeded by (game seed, roll number) so replay/resume reproduces them. **No take-back**, since undoing a roll would let a player peek at the next dice.

## Nine Men's Morris
2 players, any seats (board is symmetric). Place 9 pieces each, then move along lines; three in a row (a mill) removes an opposing piece not in a mill (any piece if all are). Flying at 3 pieces is a setup option (on by default). Lose with fewer than 3 pieces or no legal move; 50 moves each without a capture is a draw. Each step (place/move, then remove) is its own move, so take-back steps back one at a time.

## Royal Game of Ur
Finkel rules. 2 players, opposite seats (board rotated so each private lane faces its owner). 7 pieces; four binary pyramid dice (0–4). Path: 4 private squares, 8 shared, 2 private, then exact roll to bear off. Rosettes (4, 8, 14) give another roll; the central rosette is safe. Landing on an opponent in the shared lane sends it back. Rolling 0 or having no move passes the turn (dice stay visible with the reason). Tap Roll, then tap a highlighted piece or the waiting pile. Dice are seeded per roll number, so take-back can't change a roll.

## Fox and Geese
33-point cross board, orthogonal lines only. 2 players, opposite seats; Player 1 = geese (move first, board rotated so they start nearest), Player 2 = fox; rematch swaps roles. 13 geese (balanced) or 17 (easier for geese). Geese move forward or sideways; the fox moves any direction and captures by jumping, continuing to jump while it can. Geese win by trapping the fox; the fox wins when fewer than 4 geese remain or the geese can't move; 75 moves each without a capture is a draw. Strips always show each player's role.

## Dice Poker
Classic 13-box five-dice scorecard game, 1–4 players. Up to three rolls per turn, tapping dice to hold between rolls, then fill one empty box: Ones–Sixes (35 bonus at 63+), 3/4 of a kind (sum), Full house 25, Small straight 30, Large straight 40, Five of a kind 50, Chance. An extra five of a kind (after scoring 50) earns +100 and acts as a joker for full house/straights. The current player's dice and scorecard face them; empty boxes preview what the dice would score. Take-back works for a scoring choice but not a roll (`canUndo` hook). Each die slot has its own seeded stream, so holds don't change other dice.

## Backgammon
Single game, no doubling cube or gammons. 2 players, opposite seats; board rotated so player 1's home board is at their bottom-right. Opening roll (one die each, ties re-rolled) decides who starts with those dice. Full movement rules: bar entry first, hitting blots, doubles = four moves, must play both dice if any sequence allows (larger die if only one), bearing off with exact or higher die from the highest point; bearing off the last checker counts as using all dice. Tap a checker stack (or the bar) then a highlighted point or the tray. Each checker move is its own step for take-back. Strips show pip counts.

## Sprouts
2 players, any seats, 2–6 starting spots. Freehand: press on a spot, draw, lift on a spot (or back on the same one for a loop). The app validates every line: max 3 line ends per spot, no crossing other lines or itself, no passing through a spot; illegal lines turn red and are discarded with a message. A new spot appears at the line's midpoint. Normal play (last to move wins). The game auto-ends only when spot counts make it obvious (no spot with 2 free ends and fewer than two with 1); otherwise the stuck player taps **I'm stuck** (twice) and loses. Message bar + button face the current player; only the button takes touches so lines can be drawn under it.

## Memory
2–4 players; 16, 30 or 36 cards (4×4, 6×5, 6×6) with emoji pictures, shuffled from a seed set at setup. Flip two cards: a match scores the pair (owner's color + mark on the cards) and keeps the turn; a miss leaves both face up until anyone taps the board, then the turn passes. Face-up pictures rotate to face the current player. No take-back (undoing a flip would let you peek).

## Maze race
Timed, take-turns game (1–4 players), not move-by-move.
- Everyone in a round runs the **same** random maze (seeded at setup; rematch = new maze). Each runner sees it rotated to face their seat and mirrored for every other runner, so watching an earlier run doesn't give away the route.
- Recursive-backtracker generation (long winding corridors). Start in one corner, gold goal in the opposite corner.
- Sizes: Easy 8×8, Medium 12×12, Hard 16×16, Expert 20×20. Optional **fog**: only cells near the marker are visible.
- Flow per runner: "Name's run" panel facing them hides the maze → tap Start (clock starts, maze appears) → drag the marker to the goal. "Give up" (tap twice) records no time.
- Input: grab near the marker and drag; the marker keeps the grab offset so the finger needn't cover it. Fast drags move up to 4 cells per pointer event, following open corridors around corners.
- Scoring: fastest time wins the round. **All-time top 10** per size + fog setting, by player name, stored on the device; shown on the setup screen and at the end of the round (this round's entries highlighted). Strips show each player's time and any record rank.
- No take-back. Leaving mid-run discards the in-progress run (finished runs are saved).

Engine hooks added for it (optional on `GameModule`): `prepareOptions` (random seed), `SetupExtra` (leaderboard on setup), `acceptsMove` (free-form timed results), `noTakeBack`.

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

## Tutorials & How to play
Every game module has a required `tutorial` (short, kid-friendly steps: goal, a turn, special rules, a tip). Setup has a **Show tutorial / Skip** choice, defaulting to Show the first time a game is played on this device. The tutorial panel shows one step at a time (Back / Next / Skip / "Let's play!") and has a **Turn ↻** button that passes it to the next occupied seat so everyone can read it. The in-game menu has **How to play**, which opens the same panel facing whoever opened the menu.

**Back button in a game** opens the menu facing the current player; back again closes the menu (or tutorial). It never leaves the game.

## Player profiles
Saved on the device: name, emoji icon (curated set of 40), favorite color (8-color palette). Managed from **Players** on the home screen (add / edit / delete with two-tap confirm). In setup, a chip row lists profiles: tap to seat them in the first open row (adding a seat if allowed), tap again to remove; guests can still type a name. Last setup's rows are remembered.
- **Colors**: profiles claim their favorite first (seat order breaks ties); anyone clashing gets the next free palette color.
- **Icons in-game**: strips and resume list everywhere; the icon *is* the mark in tic-tac-toe, dots-and-boxes boxes, Memory pair badges and the maze marker; it's stamped on pieces in Reversi, Checkers, Morris, Ur, Backgammon and Fox and Geese. Guests keep the shape marks.
- Saved games keep a copy of each player, so editing a profile doesn't change games in progress.

## Theme & style editor
All colors, the font, text size, corner roundness, button height, strip thickness and board margin are theme tokens in `src/theme/theme.json` (labels/groups in `schema.ts`), set as CSS custom properties on `:root` at startup; the player palette lives there too. CSS and boards reference `var(--token)` only — no hard-coded colors.
- **Editor** (dev server only, not in the build): a **Style** button in the top-left corner opens a panel with color pickers, sliders and a font menu that update the running app live. **Pick** then tap anything to list just the settings that style it. Undo / Revert / **Save** (writes `theme.json` through a dev-server endpoint). Unsaved edits survive reloads in the same tab.
- Works on the Fold too: run `npm run dev` and open the LAN URL on the phone; Save writes to the PC.

## Open / Later
- Trivia (bundled offline bank) — v2.
- Simple AI opponent for odd player counts.
