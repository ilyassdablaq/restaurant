type Props = {
  className?: string;
  count?: number;
  size?: number;
  opacity?: number;
};

function CoffeeBean({ x, y, rotate, size, opacity }: { x: number; y: number; rotate: number; size: number; opacity: number }) {
  const rx = size * 0.55;
  const ry = size * 0.38;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate})`} opacity={opacity}>
      <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="currentColor" />
      <line x1="0" y1={-ry * 0.8} x2="0" y2={ry * 0.8} stroke="var(--color-background, #faf3eb)" strokeWidth={size * 0.09} strokeLinecap="round" />
    </g>
  );
}

const POSITIONS = [
  { x: 12,  y: 14,  rotate: 25,  scale: 1    },
  { x: 58,  y: 6,   rotate: -15, scale: 0.75 },
  { x: 88,  y: 28,  rotate: 55,  scale: 0.9  },
  { x: 34,  y: 82,  rotate: -40, scale: 0.65 },
  { x: 76,  y: 70,  rotate: 10,  scale: 0.8  },
  { x: 5,   y: 55,  rotate: 70,  scale: 0.7  },
];

export function CoffeeBeans({ className = "", count = 6, size = 18, opacity = 0.18 }: Props) {
  const positions = POSITIONS.slice(0, count);
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {positions.map((p, i) => (
        <CoffeeBean
          key={i}
          x={p.x}
          y={p.y}
          rotate={p.rotate}
          size={size * p.scale}
          opacity={opacity}
        />
      ))}
    </svg>
  );
}
