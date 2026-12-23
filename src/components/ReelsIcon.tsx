interface ReelsIconProps {
  className?: string;
  active?: boolean;
}

/**
 * Modern custom Reels icon with a softly rounded clapper frame and play triangle.
 * Supports crisp outline (inactive) and bold filled-play (active) states.
 */
export function ReelsIcon({ className = 'w-6 h-6', active = false }: ReelsIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded modern clapper frame */}
      <rect
        x="2.25"
        y="2.25"
        width="19.5"
        height="19.5"
        rx="6"
        stroke="currentColor"
        strokeWidth={active ? 2.25 : 1.85}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.1 : 0}
      />
      {/* Top horizontal divider */}
      <path
        d="M2.6 8.25H21.4"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.75}
        strokeLinecap="round"
      />
      {/* Angled clapper notches */}
      <path
        d="M9.1 2.45L6.7 8.15"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.75}
        strokeLinecap="round"
      />
      <path
        d="M15.65 2.45L13.25 8.15"
        stroke="currentColor"
        strokeWidth={active ? 2.1 : 1.75}
        strokeLinecap="round"
      />
      {/* Sleek rounded play triangle */}
      <path
        d="M10.1 11.75L15.4 14.85C15.72 15.04 15.72 15.51 15.4 15.7L10.1 18.8C9.77 18.99 9.35 18.75 9.35 18.37V12.18C9.35 11.8 9.77 11.56 10.1 11.75Z"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={active ? 1.2 : 1.85}
        strokeLinejoin="round"
      />
    </svg>
  );
}
