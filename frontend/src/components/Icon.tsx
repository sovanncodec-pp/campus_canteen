import type { ReactNode } from 'react';

const paths: Record<string, ReactNode> = {
  brand: <path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-3 1-4 3-4 7v3h4" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m16 16 4 4" />
    </>
  ),
  bag: (
    <>
      <path d="M4 8h16l1 13H3L4 8Z" />
      <path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </>
  ),
  heart: (
    <path d="M20.5 5.8a5 5 0 0 0-7.1 0L12 7.2l-1.4-1.4a5 5 0 0 0-7.1 7.1L12 21l8.5-8.1a5 5 0 0 0 0-7.1Z" />
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  truck: (
    <>
      <path d="M2 5h13v12H2zM15 9h4l3 4v4h-7" />
      <circle cx="6.5" cy="18" r="2" />
      <circle cx="18.5" cy="18" r="2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" />
    </>
  ),
  moon: <path d="M20.8 15A9 9 0 0 1 9 3.2 9 9 0 1 0 20.8 15Z" />,
  bowl: (
    <path d="M3 12h18a9 9 0 0 1-18 0Zm5 8h8M8 4c-3 2 3 3 0 5m4-6c-3 2 3 3 0 5m4-4c-3 2 3 3 0 5" />
  ),
  snack: (
    <path d="M5 9 3 14l5 6h8l5-6-2-5H5Zm2 0 1-3 3-2h2l3 2 1 3M7 13l2 3m3-3v3m5-3-2 3" />
  ),
  coffee: (
    <path d="M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8Zm14 1h2a3 3 0 0 1 0 6h-2M2 22h18M7 3v2m5-2v2" />
  ),
  tea: <path d="M4 9h14v4a7 7 0 0 1-14 0V9Zm14 1h2a2 2 0 0 1 0 4h-2M2 21h18m-9-12V5l3-2" />,
  juice: <path d="m5 7 2 14h10l2-14H5Zm2 5h10M12 12l3-9h4" />,
  dessert: (
    <>
      <path d="m7 11 5 11 5-11H7Z" />
      <path d="M6 11a6 6 0 0 1 12 0H6Z" />
    </>
  ),
  leaf: <path d="M20 4c-10 0-15 4-15 10a5 5 0 0 0 5 5c6 0 10-5 10-15ZM3 21 14 10" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  spark: <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  ticket: <path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Zm10 2v2m0 2v2m0 2v2" />,
};

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] ?? paths.bowl}
    </svg>
  );
}
