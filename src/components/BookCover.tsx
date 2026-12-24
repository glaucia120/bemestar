import { useEffect, useState } from 'react';
import type { Book } from '../../shared/types.ts';

interface BookCoverProps {
  book: Pick<Book, 'title' | 'subtitle' | 'category' | 'cover_url' | 'cover_theme'>;
  size?: 'card' | 'detail' | 'small';
  className?: string;
}

const THEME_STYLES: Record<
  Book['cover_theme'],
  { bg: string; border: string; accent: string; title: string; meta: string; spine: string }
> = {
  forest: {
    bg: 'bg-[#54205F]',
    border: 'border-[#F0E2F1]/40',
    accent: 'text-[#F0E2F1]',
    title: 'text-[#FFF9EF]',
    meta: 'text-[#F0E2F1]/90',
    spine: 'from-[#3B1543] via-transparent to-transparent',
  },
  navy: {
    bg: 'bg-[#41174A]',
    border: 'border-[#78A928]/55',
    accent: 'text-[#B9DB7A]',
    title: 'text-[#FFF9EF]',
    meta: 'text-[#F0E2F1]/90',
    spine: 'from-[#2A0E30] via-transparent to-transparent',
  },
  sage: {
    bg: 'bg-[#557A19]',
    border: 'border-[#FFF9EF]/40',
    accent: 'text-[#FFF9EF]',
    title: 'text-[#FFF9EF]',
    meta: 'text-[#FFF9EF]/90',
    spine: 'from-[#3D5911] via-transparent to-transparent',
  },
};

/**
 * Loads the official book cover (ImageKit URL or uploaded cover in /admin).
 * Falls back cleanly to a refined brand-palette typographic jacket if unavailable.
 */
export function BookCover({ book, size = 'card', className = '' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [book.cover_url]);

  const theme = THEME_STYLES[book.cover_theme] || THEME_STYLES.forest;
  const showImage = Boolean(book.cover_url) && !imgFailed;

  const titleClass =
    size === 'detail'
      ? 'text-2xl sm:text-3xl leading-[1.18]'
      : size === 'small'
        ? 'text-base leading-[1.2]'
        : 'text-xl leading-[1.2]';

  const padClass =
    size === 'detail' ? 'p-8 sm:p-10' : size === 'small' ? 'p-4' : 'p-6 sm:p-7';

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[6px] shadow-[0_14px_34px_-14px_rgba(84,32,95,0.28)] select-none ${className}`}
    >
      {showImage ? (
        <img
          src={book.cover_url}
          alt={`Capa do livro ${book.title}, de Glaucia Freitas`}
          referrerPolicy="no-referrer"
          loading={size === 'detail' ? 'eager' : 'lazy'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={`relative flex h-full w-full flex-col justify-between ${theme.bg} ${padClass}`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r ${theme.spine} opacity-80`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-3 sm:inset-4 border ${theme.border}`}
          />

          <div className="relative z-10 flex flex-col items-center text-center pt-2">
            <span className={`font-sans text-[11px] tracking-[0.14em] ${theme.meta}`}>
              {book.category}
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center px-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 64 14"
              className={`w-12 h-3 mb-4 opacity-80 ${theme.accent}`}
              fill="none"
            >
              <line x1="0" y1="7" x2="22" y2="7" stroke="currentColor" strokeWidth="1" />
              <path
                d="M32 2C35 5 35 9 32 12C29 9 29 5 32 2Z"
                stroke="currentColor"
                strokeWidth="1"
              />
              <line x1="42" y1="7" x2="64" y2="7" stroke="currentColor" strokeWidth="1" />
            </svg>
            <h3 className={`font-serif font-medium ${titleClass} ${theme.title}`}>
              {book.title}
            </h3>
            {size !== 'small' && (
              <p
                className={`mt-3 font-sans text-xs sm:text-[13px] leading-relaxed max-w-[24ch] ${theme.meta}`}
              >
                {book.subtitle}
              </p>
            )}
          </div>

          <div className="relative z-10 flex flex-col items-center text-center pb-1">
            <span className={`font-serif italic text-sm ${theme.accent}`}>
              Glaucia Freitas
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
