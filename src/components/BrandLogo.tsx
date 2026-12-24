interface BrandLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Horizontal typographic logo mark harmonizing with the corporate palette:
 * Morado profundo (#54205F) + Verde naturaleza (#78A928).
 */
export function BrandLogo({ variant = 'light', className = '' }: BrandLogoProps) {
  const isDark = variant === 'dark';
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 36 28"
        className="w-8 h-6 shrink-0"
        fill="none"
      >
        {/* Open book pages */}
        <path
          d="M18 22.5C14.8 20.5 10.2 19.6 4.5 20.3V8.2C10.2 7.5 14.8 8.4 18 10.4M18 22.5C21.2 20.5 25.8 19.6 31.5 20.3V8.2C25.8 7.5 21.2 8.4 18 10.4M18 10.4V22.5"
          stroke={isDark ? '#F0E2F1' : '#54205F'}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Rising nature leaves */}
        <path
          d="M18 10.4C18 6.8 16 4 12.2 3.2C12.7 6.8 15 9.2 18 10.4ZM18 10.4C18 6.8 20 4 23.8 3.2C23.3 6.8 21 9.2 18 10.4Z"
          fill="#78A928"
        />
      </svg>
      <span
        className={`font-serif text-[21px] font-medium tracking-[-0.01em] ${
          isDark ? 'text-[#FFF9EF]' : 'text-[#54205F]'
        }`}
      >
        Glaucia Freitas
      </span>
    </span>
  );
}
