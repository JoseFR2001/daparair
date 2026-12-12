interface BrandMarkProps {
  className?: string;
  isDark?: boolean;
}

export function BrandMark({
  className = 'h-8 w-8',
  isDark = false,
}: BrandMarkProps) {
  const bgFill = isDark ? '#1E293B' : '#F1F5F9';
  const primary = isDark ? '#3B82F6' : '#1D4ED8';
  const accent = isDark ? '#34D399' : '#0F766E';
  const coreDot = isDark ? '#F8FAFC' : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="512" height="512" rx="112" fill={bgFill} />
      <polygon
        points="256,56 429,156 429,356 256,456 83,356 83,156"
        fill={primary}
        fillOpacity={isDark ? '0.18' : '0.1'}
        stroke={primary}
        strokeWidth="24"
        strokeLinejoin="round"
      />
      <polygon
        points="256,128 367,192 367,320 256,384 145,320 145,192"
        fill={accent}
        fillOpacity={isDark ? '0.18' : '0.14'}
        stroke={accent}
        strokeWidth="18"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="256" r="44" fill={primary} />
      <circle cx="256" cy="256" r="18" fill={coreDot} />
      <circle cx="367" cy="192" r="16" fill={accent} />
    </svg>
  );
}
