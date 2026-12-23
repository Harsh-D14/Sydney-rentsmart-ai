/** RentSmart's own icon: a house in dots, with a red roof line and one yellow dot at the door. */

const HOUSE = ["..R..", ".R#R.", "R###R", ".#Y#."];
const FILL: Record<string, string> = { "#": "#ffffff", R: "#f5141c", Y: "#ffbd3d" };

export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="8"
        fill="#14202b"
        strokeWidth="2"
        className="logo-tile"
      />
      {HOUSE.flatMap((row, j) =>
        [...row].map((c, i) =>
          c === "." ? null : (
            <circle
              key={`${i}-${j}`}
              cx={7 + i * 6.5}
              cy={10.2 + j * 6.5}
              r={c === "Y" ? 3.3 : 2.6}
              fill={FILL[c]}
            />
          ),
        ),
      )}
    </svg>
  );
}
