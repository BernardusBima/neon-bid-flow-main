export function SolIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sol1" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#9945FF" />
          <stop offset="1" stopColor="#14F195" />
        </linearGradient>
      </defs>
      <path fill="url(#sol1)" d="M26 92.4c1-1 2.5-1.6 4-1.6h82.7c2.6 0 4 3.2 2.2 5.1l-16.3 16.5c-1 1-2.5 1.6-4 1.6H11.9c-2.6 0-4-3.2-2.2-5.1L26 92.4zM26 14.4c1.1-1 2.5-1.6 4-1.6h82.7c2.6 0 4 3.2 2.2 5.1L98.6 34.4c-1 1-2.5 1.6-4 1.6H11.9c-2.6 0-4-3.2-2.2-5.1L26 14.4zM98.6 53.2c-1-1-2.5-1.6-4-1.6H11.9c-2.6 0-4 3.2-2.2 5.1l16.3 16.5c1 1 2.5 1.6 4 1.6h82.7c2.6 0 4-3.2 2.2-5.1L98.6 53.2z" />
    </svg>
  );
}
