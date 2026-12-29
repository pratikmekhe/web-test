// A coffee bag drawn in SVG, standing in until real product photos exist.
export default function CoffeeBag({ band, label }: { band: string; label: string }) {
  const size = Math.min(8, 80 / (label.length * 0.8)); // long names get smaller letters, so they stay on the label
  return (
    <svg viewBox="0 0 200 250" role="img" aria-label={`${label} coffee bag`} className="h-full w-full">
      <rect x="0" y="0" width="200" height="250" fill="#EDE4D7" />
      <ellipse cx="100" cy="232" rx="62" ry="7" fill="#1C1714" opacity="0.12" />
      <path d="M48 40 L152 40 L160 228 L40 228 Z" fill="#1C1714" />
      <path d="M48 40 L152 40 L150 56 L50 56 Z" fill="#2a221d" />
      <rect x="56" y="104" width="88" height="70" rx="3" fill={band} />
      <text x="100" y="136" textAnchor="middle" fill="#F5EFE6" fontFamily="Georgia, serif" fontSize="13" fontWeight="600">
        EMBER
      </text>
      <text x="100" y="155" textAnchor="middle" fill="#F5EFE6" fontFamily="Arial, sans-serif" fontSize={size} letterSpacing={size / 8}>
        {label.toUpperCase()}
      </text>
    </svg>
  );
}
