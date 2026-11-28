import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { AnyGame, Edge, Result } from '../core/types';
import { deleteSave, markPlayed, putSave, type HistoryEntry, type SavedGame } from '../core/storage';
import { useWakeLock } from '../core/device';
import { isLegalMove, replay } from '../core/replay';
import { Table } from './Table';
import { PlayerStrip } from './PlayerStrip';
import { Menu } from './Menu';
import { Tutorial } from './Tutorial';
import { Celebration } from './Celebration';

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

  const state = useMemo(() => replay(game, save, history), [history]);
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

  // Latest history, including moves made since the last render. Two moves sent before a
  // re-render (e.g. a double tap) are each checked against the state the previous one left.
  const latest = useRef(history);
  latest.current = history;
  // Boards animate only moves made just now (not loading, take-back or restart).
  // Each new move gets a fresh id so boards can tell consecutive moves apart.
  const moveSerial = useRef(0);
  const [freshMove, setFreshMove] = useState(0);
  const commit = (next: HistoryEntry[], isMove = false) => {
    latest.current = next;
    setFreshMove(isMove ? ++moveSerial.current : 0);
    setHistory(next);
  };
  const before = useMemo(
    () => (freshMove && history.length ? replay(game, save, history.slice(0, -1)) : null),
    [history, freshMove],
  );
  const justMoved = before !== null ? { from: before, move: history[history.length - 1].m, id: freshMove } : undefined;

  const onMove = (m: unknown) => {
    const h = latest.current;
    const s = h === history ? state : replay(game, save, h);
    if (game.result(s) || !isLegalMove(game, s, m, h === history ? legalMoves : undefined)) return;
    const mover = game.currentPlayer(s);
    // A move by a different player than the last one starts a new turn and locks everything before it.
    if (h.length && h[h.length - 1].p !== mover) setLock(h.length);
    commit([...h, { p: mover, m }], true);
  };

  // Take-back: the last mover may undo their moves one at a time, but only moves from the
  // current turn (since `lock`). Not available once the game has ended.
  const lastEntry = history.length > lock ? history[history.length - 1] : null;
  const lastMover =
    lastEntry && !game.noTakeBack && (game.canUndo?.(lastEntry.m) ?? true) ? lastEntry.p : null;
  const takeBack = () => commit(latest.current.slice(0, -1));

  // Celebrate a win that just happened (the closing move was made now, not loaded).
  const [celebrated, setCelebrated] = useState(false);
  const winners = result?.kind === 'win' && justMoved && !celebrated ? result.winners.map((i) => players[i]) : null;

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
        <Board state={state} players={players} current={current} legalMoves={legalMoves} onMove={onMove} justMoved={justMoved} />
      </Table>
      {winners && winners.length > 0 && <Celebration winners={winners} edges={players.map((p) => p.edge)} onClose={() => setCelebrated(true)} />}
      {menuEdge && (
        <Menu
          edge={menuEdge}
          onClose={() => setMenuEdge(null)}
          onHowToPlay={() => { setTutorialEdge(menuEdge); setMenuEdge(null); }}
          onRestart={() => { commit([]); setLock(0); setMenuEdge(null); }}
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
