import { useState } from 'react';
import { Icon } from './Icon';

export function Artwork({
  src,
  alt,
  hero = false,
}: {
  src?: string | null;
  alt: string;
  hero?: boolean;
}) {
  const [bad, setBad] = useState(false);
  const path = bad && hero && src !== '/canteen/hero.webp' ? '/canteen/hero.webp' : src;

  if (path && (!bad || path !== src)) {
    return (
      <img
        src={path}
        alt={alt}
        loading={hero ? 'eager' : 'lazy'}
        onError={() => setBad(true)}
        className={`h-full w-full object-cover ${hero ? 'object-[67%_53%]' : ''}`}
      />
    );
  }

  return (
    <div className="absolute inset-0 grid place-items-center bg-[#eadfc7] text-[#705021]">
      <Icon name="bowl" size={42} />
      <span className="sr-only">{alt}</span>
    </div>
  );
}
