import { useEffect, useMemo, useState } from 'preact/hooks';
import type { AnyGame, Edge, Result } from '../core/types';
import { deleteSave, markPlayed, putSave, type HistoryEntry, type SavedGame } from '../core/storage';
import { useWakeLock } from '../core/device';
import { Table } from './Table';
import { PlayerStrip } from './PlayerStrip';
import { Menu } from './Menu';
import { Tutorial } from './Tutorial';

/** Fired by the app when the Android back button/gesture is used during a game. */
export const BACK_EVENT = 'tabletop-back';

interface Props {
  game: AnyGame;
  save: SavedGame;
  /** Open the step-by-step tutorial when the game starts. */
  showTutorial?: boolean;
  onHome: () => void;
  onRematch: () => void;
}

/**
 * Runs any GameModule: replays history into state, persists after every move,
 * and owns take-back, the per-seat menu and end-of-game controls.
 */
export function GameHost({ game, save, showTutorial, onHome, onRematch }: Props) {
  const { players } = save;
  const [history, setHistory] = useState<HistoryEntry[]>(save.history);
  const [lock, setLock] = useState(() => save.lock ?? turnStart(save.history));
  const [menuEdge, setMenuEdge] = useState<Edge | null>(null);
  const [tutorialEdge, setTutorialEdge] = useState<Edge | null>(showTutorial ? players[0].edge : null);
  useWakeLock();
  useEffect(() => markPlayed(game.id), []);

  const state = useMemo(
    () => history.reduce((s, h) => game.applyMove(s, h.m), game.init(players, save.options)),
    [history],
  );
  const result = game.result(state);
  const current = game.currentPlayer(state);
  const legalMoves = useMemo(() => (result ? [] : game.legalMoves(state)), [state]);
  const scores = game.scores?.(state);

  // Back button: close whatever overlay is open, otherwise open the menu facing the current player.
  useEffect(() => {
    const onBack = () => {
      if (tutorialEdge) setTutorialEdge(null);
      else if (menuEdge) setMenuEdge(null);
      else setMenuEdge(players[current].edge);
    };
    addEventListener(BACK_EVENT, onBack);
    return () => removeEventListener(BACK_EVENT, onBack);
  }, [tutorialEdge, menuEdge, current]);

  useEffect(() => {
    if (result || history.length === 0) deleteSave(save.id);
    else putSave({ ...save, history, lock, updatedAt: Date.now() });
  }, [history]);

  const onMove = (m: unknown) => {
    if (result) return;
    const key = JSON.stringify(m);
    const ok = game.acceptsMove ? game.acceptsMove(state, m) : legalMoves.some((l) => JSON.stringify(l) === key);
    if (!ok) return;
    // A move by a different player than the last one starts a new turn and locks everything before it.
    if (history.length && history[history.length - 1].p !== current) setLock(history.length);
    setHistory([...history, { p: current, m }]);
  };

  // Take-back: the last mover may undo their moves one at a time, but only moves from the
  // current turn (since `lock`). Not available once the game has ended.
  const lastEntry = history.length > lock ? history[history.length - 1] : null;
  const lastMover =
    lastEntry && !game.noTakeBack && (game.canUndo?.(lastEntry.m) ?? true) ? lastEntry.p : null;
  const takeBack = () => setHistory(history.slice(0, -1));

  // After the game, show the result label alongside any game-specific status (e.g. a run time).
  const statusFor = (i: number) => {
    const extra = game.playerStatus?.(state, i);
    if (!result) return extra;
    return [resultLabel(result, i), extra].filter(Boolean).join(' · ');
  };

  const seats = Object.fromEntries(
    players.map((p, i) => [
      p.edge,
      <PlayerStrip player={p} active={!result && i === current} score={scores?.[i]} status={statusFor(i)}>
        {result ? (
          <>
            <button class="btn btn--sm btn--primary" onClick={onRematch}>Rematch</button>
            <button class="btn btn--sm" onClick={onHome}>Home</button>
          </>
        ) : (
          <>
            {lastMover === i && <button class="btn btn--sm" onClick={takeBack}>Take back</button>}
            <button class="btn btn--sm btn--icon" aria-label="Menu" onClick={() => setMenuEdge(p.edge)}>
              <MenuIcon />
            </button>
          </>
        )}
      </PlayerStrip>,
    ]),
  );

  const Board = game.Board;
  return (
    <>
      <Table seats={seats} active={result ? undefined : { edge: players[current].edge, color: players[current].color }}>
        <Board state={state} players={players} current={current} legalMoves={legalMoves} onMove={onMove} />
      </Table>
      {menuEdge && (
        <Menu
          edge={menuEdge}
          onClose={() => setMenuEdge(null)}
          onHowToPlay={() => { setTutorialEdge(menuEdge); setMenuEdge(null); }}
          onRestart={() => { setHistory([]); setLock(0); setMenuEdge(null); }}
          onHome={onHome}
        />
      )}
      {tutorialEdge && (
        <Tutorial
          title={game.name}
          steps={game.tutorial}
          edge={tutorialEdge}
          edges={players.map((p) => p.edge)}
          onClose={() => setTutorialEdge(null)}
        />
      )}
    </>
  );
}

/** Index where the trailing run of moves by the last mover begins. */
function turnStart(history: HistoryEntry[]): number {
  let i = history.length;
  while (i > 0 && history[i - 1].p === history[history.length - 1].p) i--;
  return i;
}

function resultLabel(result: Result, player: number): string {
  if (result.kind === 'draw') return 'Draw';
  if (!result.winners.includes(player)) return '';
  return result.winners.length > 1 ? 'Tie!' : 'Winner!';
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
    </svg>
  );
}
