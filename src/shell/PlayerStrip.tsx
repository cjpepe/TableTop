import type { ComponentChildren } from 'preact';
import type { Player } from '../core/types';
import { PlayerMark } from './PlayerMark';

interface Props {
  player: Player;
  active: boolean;
  score?: number;
  /** Overrides the default "Your turn" label. */
  status?: string;
  children?: ComponentChildren;
}

/** A player's info bar along their table edge. Rotation is handled by the enclosing seat cell. */
export function PlayerStrip({ player, active, score, status, children }: Props) {
  const label = status ?? (active ? 'Your turn' : undefined);
  return (
    <div class={`strip ${active ? 'strip--active' : ''}`} style={{ '--player-color': player.color }}>
      <PlayerMark shape={player.shape} color={player.color} size="1.4em" />
      <span class="strip__name">{player.name}</span>
      {score !== undefined && <span class="strip__score">{score}</span>}
      <span class="strip__spacer" />
      {label && <span class="strip__status">{label}</span>}
      {children}
    </div>
  );
}
