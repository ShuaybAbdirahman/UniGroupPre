interface BrandLogoProps {
  size?: 'sm' | 'md';
  inverted?: boolean;
}

export function BrandLogo({ size = 'md', inverted = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';

  return (
    <span className="inline-flex items-center gap-3 shrink-0">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={inverted ? '#0F1E3D' : '#1E3A8A'}
          stroke={inverted ? 'rgba(255,255,255,0.4)' : 'none'}
          strokeWidth="1.5"
        />
        <path
          d="M11 13.5C11 12.1193 12.1193 11 13.5 11H18.5C19.3284 11 20 11.6716 20 12.5V28.5C20 27.6716 19.3284 27 18.5 27H13.5C12.1193 27 11 25.8807 11 24.5V13.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M29 13.5C29 12.1193 27.8807 11 26.5 11H21.5C20.6716 11 20 11.6716 20 12.5V28.5C20 27.6716 20.6716 27 21.5 27H26.5C27.8807 27 29 25.8807 29 24.5V13.5Z"
          fill="#93C5FD"
        />
        <circle cx="20" cy="10" r="3" fill="#F59E0B" />
      </svg>
      <span
        className={`font-display font-extrabold tracking-tight whitespace-nowrap ${
          size === 'sm' ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
        } ${inverted ? 'text-white' : 'text-slate-950'}`}
      >
        UniGroup{' '}
        <span className={inverted ? 'text-yellow-300' : 'text-[#4189DD]'}>
          Prep
        </span>
      </span>
    </span>
  );
}
