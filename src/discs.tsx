import { useId } from 'react';
import { FARES, type Fares } from './domain/types';

// Tell's one picture: rounds are discs, and an idea is where they overlap.
// A round where the idea held covers the middle; where it bent, the disc only
// reaches it; where it broke, the disc stays outside, an outline.

const R = 27;
const REACH: Record<Fares, number> = { holds: 16, bends: 27, breaks: 40 };

export function Discs({ fares, className }: { fares: Fares[]; className?: string }) {
  const id = useId();
  const n = fares.length;
  const discs = fares.map((f, i) => {
    const turn = (n === 2 ? Math.PI : -Math.PI / 2) + (i * 2 * Math.PI) / n;
    return { f, x: 50 + REACH[f] * Math.cos(turn), y: 50 + REACH[f] * Math.sin(turn), ink: i % 2 ? 'ink-b' : 'ink-a' };
  });
  const held = discs.filter((d) => d.f === 'holds');
  // The middle: what every disc that held has in common, each clipped by the ones before.
  const middle = held.reduce<React.ReactNode>((inner, _, i) => <g clipPath={`url(#${id}-${i})`}>{inner}</g>, <rect className="lens" width="100" height="100" />);
  return (
    <svg viewBox="0 0 100 100" className={`discs${className ? ` ${className}` : ''}`} role="img" aria-label={`Met in ${n} ${n === 1 ? 'round' : 'rounds'}: ${fares.map((f) => FARES[f].toLowerCase()).join(', ')}`}>
      <defs>
        {held.map((d, i) => (
          <clipPath key={i} id={`${id}-${i}`}>
            <circle cx={d.x} cy={d.y} r={R} />
          </clipPath>
        ))}
      </defs>
      {discs.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.f === 'breaks' ? 9 : R} className={d.f === 'breaks' ? 'ink-out' : d.ink} />
      ))}
      {held.length > 1 ? middle : <circle className="lens" cx="50" cy="50" r={R - REACH.holds} />}
    </svg>
  );
}
