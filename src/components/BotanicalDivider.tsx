export function BotanicalDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-4 text-[#78A928] ${className}`}
    >
      <span className="h-px w-12 sm:w-20 bg-[#78A928]/45" />
      <svg viewBox="0 0 28 18" className="w-6 h-4 shrink-0" fill="none">
        <path
          d="M14 16V4M14 9C10 9 7 6.5 6 3C9.5 3 12.5 5 14 9ZM14 11C18 11 21 8.5 22 5C18.5 5 15.5 7 14 11Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="h-px w-12 sm:w-20 bg-[#78A928]/45" />
    </div>
  );
}
