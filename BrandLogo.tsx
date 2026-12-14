import React from 'react';

interface SkillSwapLogoProps {
  variant?: 'full' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-8 w-8 rounded-lg', svg: 20, title: 'text-base', tagline: 'text-[10px]' },
  md: { box: 'h-9 w-9 rounded-xl', svg: 22, title: 'text-lg', tagline: 'text-[10px]' },
  lg: { box: 'h-12 w-12 rounded-2xl', svg: 28, title: 'text-2xl', tagline: 'text-[11px]' },
};

export function BrandMarkSvg({
  size = 22,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper-left to lower-right Teaching flow arc (Deep Forest Sage) */}
      <path
        d="M6.5 14.5C6.5 9.253 10.753 5 16 5C19.55 5 22.64 6.947 24.27 9.83"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="round"
        className="text-[#1E3F35] dark:text-[#7FD1B2]"
      />
      <path
        d="M21.2 10.5H25.2V6.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#1E3F35] dark:text-[#7FD1B2]"
      />

      {/* Lower-right to upper-left Learning return arc (Warm Terracotta) */}
      <path
        d="M25.5 17.5C25.5 22.747 21.247 27 16 27C12.45 27 9.36 25.053 7.73 22.17"
        stroke="#D96B43"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M10.8 21.5H6.8V25.5"
        stroke="#D96B43"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Interlocking Central Exchange Knot (two balanced geometric facets) */}
      <path
        d="M12.2 16C12.2 13.901 13.901 12.2 16 12.2L19.8 16L16 19.8C13.901 19.8 12.2 18.099 12.2 16Z"
        fill="currentColor"
        fillOpacity="0.16"
        className="text-[#1E3F35] dark:text-[#7FD1B2]"
      />
      <circle cx="13.2" cy="16" r="2.2" fill="currentColor" className="text-[#1E3F35] dark:text-[#7FD1B2]" />
      <circle cx="18.8" cy="16" r="2.2" fill="#D96B43" />
    </svg>
  );
}

export const SkillSwapLogo: React.FC<SkillSwapLogoProps> = ({
  variant = 'full',
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const cfg = SIZE_MAP[size];

  const markBadge = (
    <div
      className={`inline-flex shrink-0 items-center justify-center border border-[#E6E2D8] bg-[#FAF8F5] shadow-xs dark:border-[#2E3431] dark:bg-[#242927] ${cfg.box}`}
    >
      <BrandMarkSvg size={cfg.svg} />
    </div>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{markBadge}</span>;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {markBadge}
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC] ${cfg.title}`}
        >
          Skill<span className="text-[#D96B43]">Swap</span>
        </span>
        {showTagline && (
          <span
            className={`mt-1 font-semibold tracking-[0.14em] uppercase text-[#66645E] dark:text-[#A6A39B] ${cfg.tagline}`}
          >
            Peer Time Exchange
          </span>
        )}
      </div>
    </div>
  );
};
