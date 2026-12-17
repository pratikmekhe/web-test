// Still image of the bean: shown on small screens, with reduced motion, without WebGL,
// and while the 3D code loads.
export default function BeanStill() {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="A roasted coffee bean" className="h-full w-full">
      <defs>
        <radialGradient id="bean" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#7a4a2c" />
          <stop offset="55%" stopColor="#4a2c1a" />
          <stop offset="100%" stopColor="#24140c" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="178" rx="52" ry="8" fill="#1C1714" opacity="0.15" />
      <g transform="rotate(-28 100 100)">
        <ellipse cx="100" cy="100" rx="52" ry="72" fill="url(#bean)" />
        <path d="M96 32 C 120 70, 80 130, 104 168" fill="none" stroke="#1a0e08" strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}
