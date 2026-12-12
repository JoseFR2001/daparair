interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="512" height="512" rx="112" fill="#F1F5F9" />
      <polygon
        points="256,56 429,156 429,356 256,456 83,356 83,156"
        fill="#1D4ED8"
        fillOpacity="0.1"
        stroke="#1D4ED8"
        strokeWidth="24"
        strokeLinejoin="round"
      />
      <polygon
        points="256,128 367,192 367,320 256,384 145,320 145,192"
        fill="#0F766E"
        fillOpacity="0.14"
        stroke="#0F766E"
        strokeWidth="18"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="256" r="44" fill="#1D4ED8" />
      <circle cx="256" cy="256" r="18" fill="#FFFFFF" />
      <circle cx="367" cy="192" r="16" fill="#0F766E" />
    </svg>
  );
}
