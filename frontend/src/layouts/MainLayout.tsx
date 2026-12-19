import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { uiClasses, type PanelType } from '../types';

export function MainLayout({
  brand,
  dark,
  kh,
  setKh,
  cartCount,
  userName,
  showSearch,
  setShowSearch,
  query,
  setQuery,
  onClearCategory,
  onExplore,
  onResetHome,
  onOpenPanel,
  notice,
  errorBanner,
  onDismissToast,
  children,
}: {
  brand: string;
  dark: boolean;
  kh: boolean;
  setKh: (value: boolean) => void;
  cartCount: number;
  userName: string | null;
  showSearch: boolean;
  setShowSearch: (updater: (value: boolean) => boolean) => void;
  query: string;
  setQuery: (value: string) => void;
  onClearCategory: () => void;
  onExplore: () => void;
  onResetHome: () => void;
  onOpenPanel: (panel: PanelType) => void;
  notice: string;
  errorBanner: string;
  onDismissToast: () => void;
  children: ReactNode;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const T = (en: string, km: string) => (kh ? km : en);

  useEffect(() => {
    if (showSearch) searchRef.current?.focus();
  }, [showSearch]);

  return (
    <div
      lang={kh ? 'km' : 'en'}
      className={`${dark ? 'campus-dark' : ''} min-h-screen bg-[#f8f6ef] text-[#22201b] dark:bg-[#141512] dark:text-[#fff9ef]`}
    >
      <header className="sticky top-0 z-20 border-b border-[#eae3d6] bg-[#fdfbf6]/95 backdrop-blur-lg dark:border-white/10 dark:bg-[#181915]/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:px-8 xl:px-14">
          <a
            href="#"
            className="flex min-h-11 shrink-0 items-center gap-2.5"
            aria-label="Campus Canteen home"
            onClick={(event) => {
              event.preventDefault();
              onResetHome();
              window.scrollTo(0, 0);
            }}
          >
            <span className="grid size-11 place-items-center rounded-[13px] border border-[#ebca74] bg-gradient-to-br from-[#f1d885] to-[#d8aa4d] text-[#342610] shadow-sm">
              <Icon name="brand" size={21} />
            </span>
            <span className="hidden leading-tight min-[370px]:block">
              <span className="block text-sm font-extrabold tracking-[.09em] uppercase">
                {brand}
              </span>
              <span className="block text-xs font-semibold text-[#755824] dark:text-[#ead097]">
                {T('Your campus. Your food.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។')}
              </span>
            </span>
          </a>

          <nav
            aria-label={T('Main navigation', 'ម៉ឺនុយមេ')}
            className="hidden items-center gap-1 lg:flex"
          >
            <a
              href="#"
              onClick={(event) => {
                event.preventDefault();
                onResetHome();
                window.scrollTo(0, 0);
              }}
              className="inline-flex min-h-11 items-center rounded-full bg-[#f4ebd4] px-4 text-sm font-bold text-[#5b3d13]"
            >
              {T('Home', 'ទំព័រដើម')}
            </a>
            <button
              onClick={onExplore}
              className="min-h-11 px-3 text-sm font-semibold hover:underline"
            >
              {T('Explore Menu', 'មើលម៉ឺនុយ')}
            </button>
            <a
              href="#categories"
              className="inline-flex min-h-11 items-center px-3 text-sm font-semibold hover:underline"
            >
              {T('Categories', 'ប្រភេទ')}
            </a>
            <button
              onClick={() => onOpenPanel('promotion')}
              className="min-h-11 px-3 text-sm font-semibold hover:underline"
            >
              {T('Promotions', 'ការផ្តល់ជូន')}
            </button>
            <button
              onClick={() => onOpenPanel('orders')}
              className="min-h-11 px-3 text-sm font-semibold hover:underline"
            >
              {T('My Orders', 'ការបញ្ជាទិញ')}
            </button>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              className={uiClasses.iconButton}
              aria-label="Search menu"
              aria-expanded={showSearch}
              onClick={() => setShowSearch((value) => !value)}
            >
              <Icon name="search" size={18} />
            </button>
            <button
              className={`${uiClasses.iconButton} hidden sm:inline-flex`}
              aria-label={kh ? 'Switch to English' : 'Switch to Khmer'}
              onClick={() => setKh(!kh)}
            >
              <span className="text-xs font-bold">{kh ? 'EN' : 'ខ្មែរ'}</span>
            </button>
            <button
              className={`${uiClasses.iconButton} relative`}
              aria-label={`Cart, ${cartCount} items`}
              onClick={() => onOpenPanel('cart')}
            >
              <Icon name="bag" size={18} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-[#e8c264] px-1.5 text-xs font-bold text-black">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              className={`${uiClasses.iconButton} !bg-[#f1e3be] !text-[#4a3616]`}
              aria-label="My account"
              onClick={() => onOpenPanel('account')}
            >
              {userName ? (
                <span className="text-sm font-bold">{userName.slice(0, 2).toUpperCase()}</span>
              ) : (
                <Icon name="user" size={18} />
              )}
            </button>
          </div>
        </div>

        {showSearch && (
          <form
            className="mx-auto flex max-w-[1440px] gap-2 px-4 pb-3 sm:px-8 xl:px-14"
            onSubmit={(event) => {
              event.preventDefault();
              onExplore();
            }}
          >
            <input
              ref={searchRef}
              className={uiClasses.inputClass}
              type="search"
              placeholder={T(
                'Search dishes, drinks, or ingredients…',
                'ស្វែងរកម្ហូប ភេសជ្ជៈ ឬគ្រឿងផ្សំ…',
              )}
              aria-label="Search dishes, drinks or ingredients"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                onClearCategory();
              }}
            />
            <button className={uiClasses.goldButton}>{T('Search', 'ស្វែងរក')}</button>
          </form>
        )}
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-12 sm:px-8 sm:pt-7 xl:px-14">
        {children}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8dfd0] pt-4 text-sm dark:border-white/10">
          <p className="font-semibold">
            {brand}{' '}
            <span className="font-normal">
              · {T('Your Campus. Your Food. Your Convenience.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។')}
            </span>
          </p>
          <span className="text-[#6e6250] dark:text-[#d6cbb9]">
            {T('Campus Canteen', 'អាហារដ្ឋានសាកលវិទ្យាល័យ')}
          </span>
        </footer>
      </main>

      <nav
        aria-label="Mobile navigation"
        className="sticky bottom-0 z-20 flex justify-around gap-1 border-t border-[#e9dfcb] bg-[#fffdf5]/95 px-2 py-1 backdrop-blur lg:hidden dark:border-white/15 dark:bg-[#1e201b]/95"
      >
        {[
          {
            icon: 'grid',
            text: T('Home', 'ទំព័រដើម'),
            click: () => {
              onResetHome();
              window.scrollTo(0, 0);
            },
          },
          { icon: 'search', text: T('Explore', 'មើលម៉ឺនុយ'), click: onExplore },
          {
            icon: 'clock',
            text: T('Orders', 'ការបញ្ជាទិញ'),
            click: () => onOpenPanel('orders'),
          },
          { icon: 'bag', text: T('Cart', 'កន្ត្រក'), click: () => onOpenPanel('cart') },
          {
            icon: 'user',
            text: T('Profile', 'ប្រវត្តិរូប'),
            click: () => onOpenPanel('account'),
          },
        ].map((item) => (
          <button
            key={item.icon}
            className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
            onClick={item.click}
          >
            <Icon name={item.icon} size={17} />
            {item.text}
          </button>
        ))}
      </nav>

      {(notice || errorBanner) && (
        <p
          role="status"
          className="fixed right-4 bottom-16 z-25 rounded-xl bg-[#211b12] px-4 py-3 text-sm text-white"
        >
          {errorBanner || notice}
          <button
            className="ml-2 min-h-11 min-w-11"
            onClick={onDismissToast}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </p>
      )}
    </div>
  );
}
