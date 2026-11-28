import { useEffect, useState } from 'preact/hooks';
import type { BoardProps } from '../../core/types';
import { EDGE_ROTATION } from '../../core/seats';
import { Die, useScatter } from '../../shell/Die';
import {
  BOXES, FIVE, UPPER, UPPER_TARGET, boxScore, isFiveOfAKind, round, upperBonus, upperTotal,
  type DicePokerMove, type DicePokerState,
} from './rules';

type Props = BoardProps<DicePokerState, DicePokerMove>;

// Dice tray and die size, in cqmin (die size matches `.dp .die` in board.css).
const TRAY_W = 88, TRAY_H = 25, DIE = 11.5;

/**
 * Current player's dice and scorecard, rotated to face them. Tap dice to hold,
 * Roll up to three times, then tap an empty box to score it.
 */
export function DicePokerBoard({ state, players, current, onMove, justMoved }: Props) {
  // Dice that were held through the roll just made stay put; the rest tumble.
  const roll = justMoved?.move.t === 'roll' ? justMoved.move : null;
  const [hold, setHold] = useState<boolean[]>(Array(5).fill(false));
  useEffect(() => setHold(Array(5).fill(false)), [state.turn, state.dice === null]);

  const spots = useScatter(state.rolls, 5, TRAY_W, TRAY_H, DIE, roll?.hold);

  const me = players[current];
  const card = state.cards[current];
  const dice = state.dice;
  const canRoll = state.rollsLeft > 0;
  const extraFive = dice && isFiveOfAKind(dice) && card[FIVE] === 50;

  const row = (box: number) => {
    const filled = card[box];
    const potential = dice && filled === null ? boxScore(dice, box, card) : null;
    return (
      <button
        class={`dp-row ${filled !== null ? 'dp-row--filled' : ''} ${potential ? 'dp-row--good' : ''}`}
        disabled={filled !== null || !dice}
        onClick={() => onMove({ t: 'score', box })}
      >
        <span>{BOXES[box]}</span>
        <span class="dp-row__val">{filled ?? potential ?? ''}</span>
      </button>
    );
  };

  return (
    <div class="dp" style={{ '--rot': `${EDGE_ROTATION[me.edge]}deg`, '--player-color': me.color }}>
      <div class="dp__head">
        <span class="fk__name">{me.name}</span>
        <span class="hint">Round {round(state)} of {BOXES.length}</span>
      </div>

      <div class="dice-tray" style={{ width: `${TRAY_W}cqmin`, height: `${TRAY_H}cqmin` }}>
        {(dice ?? [0, 0, 0, 0, 0]).map((f, i) => (
          <Die key={`${state.rolls}-${i}`} face={f} selected={hold[i]} rolling={!!roll && !roll.hold[i]} at={spots[i]}
            onClick={dice && canRoll ? () => setHold(hold.map((h, k) => (k === i ? !h : h))) : undefined} />
        ))}
      </div>

      <div class="dp__actions">
        <button class="btn btn--primary" disabled={!canRoll} onClick={() => onMove({ t: 'roll', hold: dice ? hold : Array(5).fill(false) })}>
          {dice ? `Roll again (${state.rollsLeft} left)` : 'Roll'}
        </button>
        <span class="hint">
          {!dice ? 'Roll to start your turn.' : extraFive ? 'Another five of a kind: +100 bonus!' : canRoll ? 'Tap dice to hold them, or pick a box.' : 'Pick a box to score.'}
        </span>
      </div>

      <div class="dp__card">
        <div class="dp__col">
          {Array.from({ length: UPPER }, (_, b) => row(b))}
          <div class="dp-row dp-row--sum">
            <span>Bonus (63+)</span>
            <span class="dp-row__val">{upperBonus(card) ? '35' : `${upperTotal(card)}/${UPPER_TARGET}`}</span>
          </div>
        </div>
        <div class="dp__col">
          {Array.from({ length: BOXES.length - UPPER }, (_, k) => row(UPPER + k))}
        </div>
      </div>
    </div>
  );
}
