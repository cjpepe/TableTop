import { formatTime } from './rules';
import { getRecords, recordKey } from './recordStore';

interface Props {
  size: number;
  fog: boolean;
  /** Runs to highlight (e.g. set this round), matched by name + time. */
  highlight?: { name: string; ms: number }[];
}

export function Records({ size, fog, highlight = [] }: Props) {
  const list = getRecords(recordKey(size, fog));
  return (
    <div class="records">
      <h2>Best times · {size}×{size}{fog ? ' · fog' : ''}</h2>
      {list.length === 0 ? (
        <p class="hint">No times yet. Be the first!</p>
      ) : (
        <ol>
          {list.map((r, i) => (
            <li class={highlight.some((h) => h.name === r.name && h.ms === r.ms) ? 'records__new' : undefined}>
              <span class="records__rank">{i + 1}</span>
              <span class="records__name">{r.name}</span>
              <span class="records__time">{formatTime(r.ms)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
