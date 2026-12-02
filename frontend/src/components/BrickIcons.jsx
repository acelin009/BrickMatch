
export function BrickIcon({
  size = 32,
  color = "#D01012",
  className = ""
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="5" y="22"
        width="54" height="34"
        rx="3"
        fill={color}
        stroke="#111"
        strokeWidth="2"
      />

      {[12, 27, 42].map(x => (
        <rect
          key={x}
          x={x} y="12"
          width="10" height="11"
          rx="2"
          fill={color}
          stroke="#111"
          strokeWidth="2"
        />
      ))}

      <path
        d="M6 45 H58"
        stroke="#000"
        strokeOpacity=".18"
        strokeWidth="2"
      />

      <path
        d="M10 28 H54"
        stroke="#fff"
        strokeOpacity=".3"
        strokeWidth="2"
      />
    </svg>
  );
}


export function BrickHeart({
  size = 32,
  color = "#D01012"
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <path
        d="M4 14 H26 V22 H38 V14 H60
           V36 H52 V44 H44 V52 H36
           V60 H28 V52 H20 V44 H12
           V36 H4 Z"
        fill={color}
        stroke="#8a090b"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d="M5 28 H59 M20 15 V44
           M44 15 V44 M32 23 V59"
        stroke="white"
        strokeOpacity=".25"
        strokeWidth="2"
      />
    </svg>
  );
}


export function BrickSearch({
  size = 32,
  color = "#006DB7"
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <rect
        x="4" y="18"
        width="36" height="29"
        rx="3"
        fill={color}
      />

      <rect
        x="9" y="10"
        width="10" height="9"
        rx="2"
        fill={color}
      />

      <rect
        x="25" y="10"
        width="10" height="9"
        rx="2"
        fill={color}
      />

      <circle
        cx="34" cy="32" r="17"
        fill="white"
        fillOpacity=".5"
        stroke="#111"
        strokeWidth="5"
      />

      <path
        d="M46 44 L58 56"
        stroke="#111"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}


export function BrickChart({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      {[
        { x: 4, y: 38, h: 20, c: "#D01012" },
        { x: 24, y: 24, h: 34, c: "#FFCF00" },
        { x: 44, y: 10, h: 48, c: "#006DB7" }
      ].map(bar => (
        <g key={bar.x}>
          <rect
            x={bar.x}
            y={bar.y}
            width="16"
            height={bar.h}
            rx="2"
            fill={bar.c}
            stroke="#111"
            strokeWidth="1.5"
          />

          <rect
            x={bar.x + 4}
            y={bar.y - 6}
            width="8"
            height="6"
            rx="1"
            fill={bar.c}
            stroke="#111"
            strokeWidth="1.5"
          />
        </g>
      ))}
    </svg>
  );
}


export function MinifigureIcon({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <rect
        x="24" y="3"
        width="16" height="10"
        rx="2"
        fill="#FFCF00"
        stroke="#111"
        strokeWidth="2"
      />

      <rect
        x="11" y="12"
        width="42" height="40"
        rx="10"
        fill="#FFCF00"
        stroke="#111"
        strokeWidth="2"
      />

      <circle cx="24" cy="28" r="3" fill="#111" />
      <circle cx="40" cy="28" r="3" fill="#111" />

      <path
        d="M21 36 Q32 48 43 36"
        fill="none"
        stroke="#111"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <rect
        x="22" y="52"
        width="20" height="8"
        rx="2"
        fill="#FFCF00"
        stroke="#111"
        strokeWidth="2"
      />
    </svg>
  );
}
