import { formatMoney, uiClasses, type Product } from '../types';
import { Artwork } from './Artwork';
import { Icon } from './Icon';

export function ProductCard({
  item,
  price,
  kh,
  saved,
  add,
  favorite,
  detail,
  busy,
}: {
  item: Product;
  price: number;
  kh: boolean;
  saved: boolean;
  add: () => void;
  favorite: () => void;
  detail: () => void;
  busy: boolean;
}) {
  return (
    <article className="glass-surface group min-w-0 overflow-hidden rounded-[24px] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/72 dark:hover:bg-white/[0.1]">
      <div className="relative aspect-[1.62] bg-[#e5d6b7]/70">
        <button
          onClick={detail}
          aria-label={`View ${item.name}`}
          className="absolute inset-0 w-full overflow-hidden"
        >
          <Artwork key={item.imageUrl ?? item.id} src={item.imageUrl} alt={item.name} />
        </button>
        {item.badge && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/65 bg-[#fff4d4]/75 px-2.5 py-1 text-xs font-semibold text-[#4c3410] shadow-sm backdrop-blur-md">
            {item.badge}
          </span>
        )}
        <button
          onClick={favorite}
          disabled={busy}
          aria-pressed={saved}
          aria-label={`${saved ? 'Remove from' : 'Save to'} favorites: ${item.name}`}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full border border-white/70 bg-white/65 text-[#3c2c1e] shadow-[0_4px_14px_rgba(32,22,8,0.12)] backdrop-blur-xl transition-all hover:bg-white/90"
        >
          <Icon
            name="heart"
            size={17}
            className={saved ? 'fill-[#a44736] text-[#a44736]' : ''}
          />
        </button>
      </div>
      <div className="p-4">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[#625b50] dark:text-[#ddd1bc]">
          {item.rating ? (
            <span className="inline-flex items-center gap-1">
              <Icon name="star" size={14} className="fill-[#daab44] text-[#8b5c14]" />
              {item.rating.toFixed(1)}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <Icon name="clock" size={14} />
            {item.minutes} {kh ? 'នាទី' : 'min'}
          </span>
        </div>
        <button
          onClick={detail}
          className="min-h-11 text-left text-base leading-tight font-bold hover:underline"
        >
          {kh ? item.khmer || item.name : item.name}
        </button>
        {item.khmer && !kh && (
          <p lang="km" className="text-sm text-[#74644e] dark:text-[#d6cbb9]">
            {item.khmer}
          </p>
        )}
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-[#625b50] dark:text-[#ddd1bc]">
          {kh ? item.descriptionKhmer || item.description : item.description}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eee8de] pt-3 dark:border-white/10">
          <div>
            <span className="text-lg font-extrabold">{formatMoney(price)}</span>
            {price < item.priceCents && (
              <s className="ml-2 text-sm text-[#6e6250] dark:text-[#ddd1bc]">
                {formatMoney(item.priceCents)}
              </s>
            )}
          </div>
          <button
            className={`${uiClasses.goldButton} !px-3`}
            onClick={add}
            disabled={busy}
            aria-label={`Add ${item.name} to cart`}
          >
            <Icon name="plus" size={16} />
            <span className="hidden sm:inline">{kh ? 'បន្ថែម' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
