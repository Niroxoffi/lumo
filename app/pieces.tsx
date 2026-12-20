import {
  Glasses,
  Headphones,
  Crown,
  Heart,
  Star,
  Zap,
  Sparkles,
  Music,
} from "lucide-react";
const accessories = [
  Glasses,
  Headphones,
  Crown,
  Heart,
  Star,
  Zap,
  Sparkles,
  Music,
];
export function Avatar({ n, size = 48 }: { n: number; size?: number }) {
  const Badge = accessories[n];
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="shrink-0"
    >
      <circle
        cx="50"
        cy="50"
        r="48"
        stroke="#fff9"
        strokeWidth="3"
        fill={
          [
            "#84dcff",
            "#ffb8db",
            "#ffd676",
            "#abb8ff",
            "#aff6b1",
            "#ffd2a5",
            "#f5abff",
            "#90f4e3",
          ][n]
        }
      />
      <g
        fill={
          [
            "#248bff",
            "#f560ac",
            "#ffa526",
            "#7873ff",
            "#1cb892",
            "#ff7352",
            "#b752ef",
            "#12b6c8",
          ][n]
        }
      >
        <path d="M14 55Q10 1 36 31Q50 27 64 31Q90 1 86 55Q91 91 50 91Q9 91 14 55" />
      </g>
      <ellipse cx="50" cy="63" rx="31" ry="23" fill="#ffffffe8" />
      <g fill="#132458">
        <ellipse cx="36" cy="60" rx="4" ry="6" />
        <ellipse cx="64" cy="60" rx="4" ry="6" />
      </g>
      <path
        d="M44 69Q50 77 56 69"
        stroke="#132458"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <Badge
        x="36"
        y="12"
        width="28"
        height="28"
        fill="#fff"
        color="#20225b"
        strokeWidth="2.5"
      />
    </svg>
  );
}
export function Pool() {
  return (
    <div aria-hidden className="pool-art">
      <div className="cue" />
      <div className="orb red">3</div>
      <div className="orb yellow">1</div>
      <div className="orb eight">
        <b>8</b>
      </div>
    </div>
  );
}
export function TileArt({ index }: { index: number }) {
  return (
    <svg aria-hidden viewBox="0 0 120 90" width="105" height="78">
      {index === 0 ? (
        <>
          <g transform="rotate(18 67 50)">
            <path
              fill="white"
              d="M51 74Q44 61 55 42Q60 31 54 21A10 10 0 1 1 72 21Q67 31 72 42Q84 61 76 74Z"
            />
            <path stroke="#ff456e" strokeWidth="6" d="M56 35h15" />
          </g>
          <circle cx="42" cy="61" r="25" fill="#45248a" />
          <circle cx="35" cy="52" r="4" fill="#1b1249" />
          <circle cx="46" cy="48" r="4" fill="#1b1249" />
          <circle cx="46" cy="59" r="4" fill="#1b1249" />
        </>
      ) : index === 1 ? (
        <>
          <ellipse cx="59" cy="66" rx="48" ry="16" fill="#9cef73" />
          <ellipse cx="72" cy="64" rx="11" ry="4" fill="#10625b" />
          <path stroke="white" strokeWidth="4" d="M72 64V8" />
          <path d="M74 8L104 21L74 32Z" fill="#ff4161" />
          <circle cx="34" cy="57" r="13" fill="white" />
        </>
      ) : index === 2 ? (
        <path
          fill="#fff9df"
          stroke="#ffd398"
          strokeWidth="3"
          d="M30 80V70Q61 48 64 35L41 49L28 37L52 9L55 19L71 8V20Q94 26 84 68L90 80ZM49 31a3 3 0 1 0 1 0"
        />
      ) : (
        <g transform="rotate(-16 60 45)">
          <rect x="28" y="18" width="64" height="64" rx="16" fill="#bbdfff" />
          <rect x="28" y="10" width="64" height="64" rx="16" fill="white" />
          {[44, 76, 60, 44, 76].map((x, i) => (
            <circle
              key={i}
              cx={x}
              cy={[26, 26, 42, 58, 58][i]}
              r="6"
              fill="#395cf7"
            />
          ))}
        </g>
      )}
    </svg>
  );
}
