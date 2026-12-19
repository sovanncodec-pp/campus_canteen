import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { createContentHelper, uiClasses, type ContentNode, type PanelType } from '../types';

export function MainLayout({
  brand,
  contentNodes,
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
  onOpenAuth,
  onNavigateAdmin,
  notice,
  errorBanner,
  onDismissToast,
  children,
}: {
  brand: string;
  contentNodes?: ContentNode[];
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
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
  onNavigateAdmin?: () => void;
  notice: string;
  errorBanner: string;
  onDismissToast: () => void;
  children: ReactNode;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const cms = createContentHelper(contentNodes, kh);
  const resolvedBrand = cms.title('global.brand', brand, brand);

  useEffect(() => {
    if (showSearch) searchRef.current?.focus();
  }, [showSearch]);

  return (
    <div
      lang={kh ? 'km' : 'en'}
      className={`${dark ? 'campus-dark' : ''} glass-canvas min-h-screen text-[#1f1b15] dark:text-[#fff9ef]`}
    >
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/52 shadow-[0_8px_32px_rgba(86,56,20,0.06)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/12 dark:bg-[#171814]/58 dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:px-8 xl:px-14">
          <a
            href="/"
            className="flex min-h-11 shrink-0 items-center gap-2.5"
            aria-label={`${resolvedBrand} home`}
            onClick={(event) => {
              event.preventDefault();
              onResetHome();
              window.scrollTo(0, 0);
            }}
          >
            <span className="grid size-11 place-items-center rounded-[14px] border border-[#f5dfa0]/80 bg-gradient-to-br from-[#f4dc8e] to-[#d8aa4d] text-[#342610] shadow-[0_6px_18px_rgba(184,132,34,0.28),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Icon name="brand" size={21} />
            </span>
            <span className="hidden leading-tight min-[370px]:block">
              <span className="block text-sm font-bold tracking-[.07em] uppercase">
                {resolvedBrand}
              </span>
              <span className="block text-xs font-medium text-[#755824] dark:text-[#ead097]">
                {cms.body(
                  'global.brand',
                  'Your campus. Your food.',
                  'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។',
                )}
              </span>
            </span>
          </a>

          {cms.visible('global.nav') && (
            <nav
              aria-label={cms.title('global.nav', 'Main navigation', 'ម៉ឺនុយមេ')}
              className="hidden items-center gap-1 rounded-full border border-white/70 bg-white/42 p-1 shadow-[0_4px_20px_rgba(86,56,20,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl lg:flex dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
            >
              {cms.visible('global.nav.home') && (
                <a
                  href="/"
                  onClick={(event) => {
                    event.preventDefault();
                    onResetHome();
                    window.scrollTo(0, 0);
                  }}
                  className="inline-flex min-h-9 items-center rounded-full border border-[#ead49a]/70 bg-gradient-to-b from-[#f8eccb]/90 to-[#efd89b]/80 px-4 text-sm font-semibold text-[#4e3410] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
                >
                  {cms.title('global.nav.home', 'Home', 'ទំព័រដើម')}
                </a>
              )}
              {cms.visible('global.nav.explore') && (
                <button
                  onClick={onExplore}
                  className="min-h-9 rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-white/60 dark:hover:bg-white/10"
                >
                  {cms.title('global.nav.explore', 'Explore Menu', 'មើលម៉ឺនុយ')}
                </button>
              )}
              {cms.visible('global.nav.categories') && (
                <a
                  href="#categories"
                  className="inline-flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-white/60 dark:hover:bg-white/10"
                >
                  {cms.title('global.nav.categories', 'Categories', 'ប្រភេទ')}
                </a>
              )}
              {cms.visible('global.nav.promotions') && (
                <button
                  onClick={() => onOpenPanel('promotion')}
                  className="min-h-9 rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-white/60 dark:hover:bg-white/10"
                >
                  {cms.title('global.nav.promotions', 'Promotions', 'ការផ្តល់ជូន')}
                </button>
              )}
              {cms.visible('global.nav.orders') && (
                <button
                  onClick={() => onOpenPanel('orders')}
                  className="min-h-9 rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-white/60 dark:hover:bg-white/10"
                >
                  {cms.title('global.nav.orders', 'My Orders', 'ការបញ្ជាទិញ')}
                </button>
              )}
            </nav>
          )}

          <div className="flex items-center gap-1 sm:gap-2">
            {cms.visible('global.search') && (
              <button
                className={uiClasses.iconButton}
                aria-label="Search menu"
                aria-expanded={showSearch}
                onClick={() => setShowSearch((value) => !value)}
              >
                <Icon name="search" size={18} />
              </button>
            )}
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
            {userName ? (
              <button
                className={`${uiClasses.iconButton} !border-[#ecd59a]/80 !bg-[#f3e3b8]/78 !text-[#4a3616]`}
                aria-label="My account"
                onClick={() => onOpenPanel('account')}
              >
                <span className="text-sm font-bold">{userName.slice(0, 2).toUpperCase()}</span>
              </button>
            ) : (
              <>
                <button
                  className={`${uiClasses.lineButton} hidden !min-h-10 !px-3.5 md:inline-flex`}
                  onClick={() => (onOpenAuth ? onOpenAuth('signin') : onOpenPanel('account'))}
                >
                  {kh ? 'ចូលប្រើ' : 'Sign in'}
                </button>
                <button
                  className={`${uiClasses.goldButton} hidden !min-h-10 !px-3.5 md:inline-flex`}
                  onClick={() => (onOpenAuth ? onOpenAuth('signup') : onOpenPanel('account'))}
                >
                  {kh ? 'បង្កើតគណនី' : 'Sign up'}
                </button>
                <button
                  className={`${uiClasses.iconButton} !border-[#ecd59a]/80 !bg-[#f3e3b8]/78 !text-[#4a3616] md:hidden`}
                  aria-label="Sign in or sign up"
                  onClick={() => (onOpenAuth ? onOpenAuth('signin') : onOpenPanel('account'))}
                >
                  <Icon name="user" size={18} />
                </button>
              </>
            )}
          </div>
        </div>

        {showSearch && cms.visible('global.search') && (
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
              placeholder={cms.title(
                'global.search.placeholder',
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
            <button className={uiClasses.goldButton}>
              {cms.title('global.search.button', 'Search', 'ស្វែងរក')}
            </button>
          </form>
        )}
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-12 sm:px-8 sm:pt-7 xl:px-14">
        {children}

        {cms.visible('footer.content') && (
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8dfd0]/80 pt-4 text-sm dark:border-white/10">
            <p className="font-semibold">
              {resolvedBrand}{' '}
              <span className="font-normal">
                ·{' '}
                {cms.title(
                  'footer.tagline',
                  'Your Campus. Your Food. Your Convenience.',
                  'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។',
                )}
              </span>
            </p>
            <div className="flex items-center gap-4 text-[#6e6250] dark:text-[#d6cbb9]">
              <span>
                {cms.title('footer.label', 'Campus Canteen', 'អាហារដ្ឋានសាកលវិទ្យាល័យ')}
              </span>
              {onNavigateAdmin && cms.visible('footer.admin_link') && (
                <a
                  href="/admin"
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigateAdmin();
                  }}
                  className="font-semibold text-[#7a5610] transition-colors hover:text-[#4e3410] dark:text-[#e8c264] dark:hover:text-[#ffe5ac]"
                >
                  {cms.title('footer.admin_link', 'Admin Portal', 'ផ្ទាំងគ្រប់គ្រង')}
                </a>
              )}
            </div>
          </footer>
        )}
      </main>

      {cms.visible('global.mobile_nav') && (
        <nav
          aria-label="Mobile navigation"
          className="sticky bottom-0 z-20 flex justify-around gap-1 border-t border-white/65 bg-white/60 px-2 py-1.5 shadow-[0_-8px_28px_rgba(86,56,20,0.08)] backdrop-blur-2xl backdrop-saturate-150 lg:hidden dark:border-white/12 dark:bg-[#171814]/70"
        >
          {[
            {
              key: 'global.mobile_nav.home',
              icon: 'grid',
              text: cms.title('global.mobile_nav.home', 'Home', 'ទំព័រដើម'),
              click: () => {
                onResetHome();
                window.scrollTo(0, 0);
              },
            },
            {
              key: 'global.mobile_nav.explore',
              icon: 'search',
              text: cms.title('global.mobile_nav.explore', 'Explore', 'មើលម៉ឺនុយ'),
              click: onExplore,
            },
            {
              key: 'global.mobile_nav.orders',
              icon: 'clock',
              text: cms.title('global.mobile_nav.orders', 'Orders', 'ការបញ្ជាទិញ'),
              click: () => onOpenPanel('orders'),
            },
            {
              key: 'global.mobile_nav.cart',
              icon: 'bag',
              text: cms.title('global.mobile_nav.cart', 'Cart', 'កន្ត្រក'),
              click: () => onOpenPanel('cart'),
            },
            {
              key: 'global.mobile_nav.profile',
              icon: 'user',
              text: cms.title('global.mobile_nav.profile', 'Profile', 'ប្រវត្តិរូប'),
              click: () => onOpenPanel('account'),
            },
          ]
            .filter((item) => cms.visible(item.key))
            .map((item) => (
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
      )}

      {(notice || errorBanner) && (
        <p
          role="status"
          className="fixed right-4 bottom-16 z-25 rounded-2xl border border-white/15 bg-[#1e1912]/80 px-4 py-3 text-sm text-white shadow-2xl backdrop-blur-2xl"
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
