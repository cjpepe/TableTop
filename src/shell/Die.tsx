/** Pip positions on a 3x3 grid; face 0 is a blank die (not rolled yet). */
const PIPS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Shared die for dice games. Sizes come from the `.die` CSS (container-relative). */
export function Die({ face, selected, small, rolling, onClick }: {
  face: number; selected?: boolean; small?: boolean; rolling?: boolean; onClick?: () => void;
}) {
  const cls = ['die', small && 'die--small', selected && 'die--selected', rolling && 'die--rolling', onClick && 'die--tap']
    .filter(Boolean).join(' ');
  return (
    <button class={cls} onClick={onClick} disabled={!onClick} aria-label={face ? `Die showing ${face}` : 'Die'}>
      {Array.from({ length: 9 }, (_, k) => <span class={PIPS[face].includes(k) ? 'pip' : ''} />)}
    </button>
  );
}
