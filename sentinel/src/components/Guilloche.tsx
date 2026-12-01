// Guilloché: the fine engraved rosette on banknotes and cheques, drawn as SVG.
// Each ring is a hypotrochoid: a point on a small circle rolling inside a larger one.

function rosette(cx: number, cy: number, R: number, r: number, d: number, steps = 900) {
  const k = (R - r) / r;
  // the curve closes after r / gcd(R, r) turns of the outer circle
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const turns = r / gcd(R, r);
  const end = Math.PI * 2 * turns;
  let path = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end;
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos(k * t);
    const y = cy + (R - r) * Math.sin(t) - d * Math.sin(k * t);
    path += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return path + "Z";
}

const RINGS = [
  { R: 120, r: 7, d: 16 },
  { R: 96, r: 8, d: 14 },
  { R: 72, r: 9, d: 12 },
  { R: 48, r: 6, d: 9 },
].map((g) => rosette(150, 150, g.R, g.r, g.d));

export default function Guilloche({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinejoin="round">
        {RINGS.map((d, i) => (
          <path key={i} d={d} opacity={0.55 - i * 0.08} />
        ))}
        <circle cx="150" cy="150" r="138" strokeWidth="0.5" opacity="0.4" />
        <circle cx="150" cy="150" r="143" strokeWidth="0.5" opacity="0.25" />
      </g>
    </svg>
  );
}
