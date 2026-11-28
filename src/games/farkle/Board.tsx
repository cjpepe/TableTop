import { useEffect, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { Die, useScatter } from '../../shell/Die';
import { scoreDice, selectionScore, sixDiceCombo, type FarkleMove, type FarkleState } from './rules';

type Props = BoardProps<FarkleState, FarkleMove>;

// Dice tray and die size, in cqmin (die size matches .die in shell/die.css).
const TRAY_W = 80, TRAY_H = 36, DIE = 13;

/**
 * Dice tray + controls, rotated to face whoever's turn it is.
 * Tap dice to set them aside, then Roll the rest or Bank.
 */
export function FarkleBoard({ state, players, current, onMove, justMoved }: Props) {
  const freshRoll = justMoved?.move.t === 'roll';
  const [sel, setSel] = useState<number[]>([]);
  const [help, setHelp] = useState(false);
  useEffect(() => setSel([]), [state.rolls, state.turn]);

  const me = players[current];
  const selScore = selectionScore(state, sel);
  const valid = selScore > 0;
  const rollCount = state.dice.length - sel.length || 6;
  const toggle = (i: number) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]);

  const spots = useScatter(state.rolls, state.dice.length, TRAY_W, TRAY_H, DIE);

  const combo = state.phase === 'rolled' ? sixDiceCombo(state.dice) : null;
  const allSelected = sel.length === state.dice.length;

  let message = '';
  if (state.phase === 'farkled') message = `Farkle! No scoring dice${state.turnPoints ? `. ${state.turnPoints} points lost.` : '.'}`;
  else if (state.phase === 'start') message = 'Roll to start your turn.';
  else if (combo && !allSelected) message = `${combo.name}! Take all six dice for ${combo.points.toLocaleString()}.`;
  else if (sel.length && !valid) message = 'Those dice don’t all score.';
  else if (state.hotDice) message = 'Hot dice! All six are back. Pick your scoring dice.';
  else if (!sel.length) message = 'Tap scoring dice to set them aside.';

  return (
    <div class="fk" style={{ '--rot': `${EDGE_ROTATION[me.edge]}deg`, '--player-color': me.color }}>
      <div class="fk__top">
        <span>Goal {state.target.toLocaleString()}</span>
        <button class="btn btn--sm" onClick={() => setHelp(!help)}>{help ? 'Close' : 'Scoring'}</button>
      </div>

      {state.finalRound && !state.over && (
        <div class="fk__final">
          Final round! {players[state.finalRound.by].name} has {state.scores[state.finalRound.by].toLocaleString()}
        </div>
      )}

      {help ? (
        <ScoringHelp />
      ) : (
        <>
          <div class="fk__turn">
            <span class="fk__name">{me.name}</span>
            <span class="fk__points">{(state.turnPoints + selScore).toLocaleString()}</span>
            <span class="hint">this turn</span>
          </div>

          <div class="fk__kept">
            {state.kept.map((g) => (
              <span class="fk__group">
                {g.map((f) => <Die face={f} small />)}
                <span class="hint">+{scoreDice(g)}</span>
              </span>
            ))}
          </div>

          <div class={`dice-tray fk__tray ${state.phase === 'farkled' ? 'fk__tray--farkle' : ''}`}
            style={{ width: `${TRAY_W}cqmin`, height: `${TRAY_H}cqmin` }}>
            {state.dice.map((f, i) => (
              <Die key={`${state.rolls}-${i}`} face={f} selected={sel.includes(i)} rolling={freshRoll} at={spots[i]}
                onClick={state.phase === 'rolled' ? () => toggle(i) : undefined} />
            ))}
          </div>

          <p class="fk__msg">{message}</p>

          {combo && !allSelected && (
            <button class="btn" onClick={() => setSel(state.dice.map((_, i) => i))}>
              Take all six ({combo.points.toLocaleString()})
            </button>
          )}

          <div class="fk__actions">
            {state.phase === 'start' && (
              <button class="btn btn--primary" onClick={() => onMove({ t: 'roll', keep: [] })}>Roll dice</button>
            )}
            {state.phase === 'rolled' && (
              <>
                <button class="btn btn--primary" disabled={!valid} onClick={() => onMove({ t: 'roll', keep: sel })}>
                  Roll {rollCount}
                </button>
                <button class="btn" disabled={!valid} onClick={() => onMove({ t: 'bank', keep: sel })}>
                  Bank {(state.turnPoints + selScore).toLocaleString()}
                </button>
              </>
            )}
            {state.phase === 'farkled' && (
              <button class="btn btn--primary" onClick={() => onMove({ t: 'end' })}>Next player</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ScoringHelp() {
  const rows: [string, string][] = [
    ['Single 1', '100'],
    ['Single 5', '50'],
    ['Three 1s', '1,000'],
    ['Three of a kind (2–6)', '100 × number'],
    ['Four of a kind', '1,000'],
    ['Five of a kind', '2,000'],
    ['Six of a kind', '3,000'],
    ['Straight 1–6', '1,500'],
    ['Three pairs', '1,500'],
    ['Four of a kind + a pair', '1,500'],
    ['Two triplets', '2,500'],
  ];
  return (
    <div class="fk__help">
      <table>
        {rows.map(([a, b]) => (
          <tr><td>{a}</td><td>{b}</td></tr>
        ))}
      </table>
      <p class="hint">Set aside at least one scoring die each roll. Use all six and you roll all six again. Roll nothing that scores and you lose the turn’s points.</p>
    </div>
  );
}
