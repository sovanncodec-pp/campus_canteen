import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Artwork } from '../components/Artwork';
import { AuthForm, type AuthMode } from '../components/AuthForm';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { ProductCard } from '../components/ProductCard';
import { useCanteen } from '../hooks/useCanteen';
import { MainLayout } from '../layouts/MainLayout';
import {
  createContentHelper,
  formatMoney,
  priceForRole,
  uiClasses,
  type FulfillmentMode,
  type PanelType,
  type Product,
} from '../types';

const PANELS: PanelType[] = [
  'account',
  'cart',
  'orders',
  'favorites',
  'promotion',
  'location',
  'detail',
];

export function HomePage({ onNavigateAdmin }: { onNavigateAdmin?: () => void }) {
  const {
    store,
    storeLoading,
    storeError,
    session,
    busy,
    error,
    setError,
    notice,
    setNotice,
    refreshSession,
    signIn,
    signInEmail,
    signUpEmail,
    resetPassword,
    signOutUser,
    setCartQuantity,
    toggleFavorite,
    saveProfile,
    checkout,
  } = useCanteen();

  const [panel, setPanel] = useState<PanelType | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [dark, setDark] = useState(false);
  const [kh, setKh] = useState(false);
  const [mode, setMode] = useState<FulfillmentMode>('pickup');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [all, setAll] = useState(false);
  const [sort, setSort] = useState('');
  const [chosen, setChosen] = useState<Product | null>(null);
  const [notes, setNotes] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileCampusId, setProfileCampusId] = useState('');

  const pending = useRef<{ action: 'cart' | 'favorite'; id: number; quantity?: number } | null>(
    null,
  );
  const checkoutKey = useRef('');

  const T = (en: string, km: string) => (kh ? km : en);
  const label = (item: { name: string; khmer?: string | null }) =>
    kh ? item.khmer || item.name : item.name;

  useEffect(() => {
    if (session.user) {
      setProfileName(session.user.name);
      setProfileCampusId(session.user.campusId);
    }
  }, [session.user]);

  useEffect(() => {
    if (panel !== 'orders' || !session.user) return;
    const timer = window.setInterval(() => {
      void refreshSession().catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [panel, session.user, refreshSession]);

  const pickPanel = (next: PanelType | null) => {
    setError('');
    setPanel(next);
  };

  const priceFor = (product: Product) =>
    priceForRole(product, session.user?.accountType ?? 'guest');

  const explore = (full = true, nextCategory = '') => {
    setAll(full);
    setCategory(nextCategory);
    setQuery('');
    document.getElementById('menu')?.scrollIntoView({ block: 'start' });
  };

  const resetHome = () => {
    setAll(false);
    setCategory('');
    setQuery('');
  };

  const runCustomerAction = async (
    action: 'cart' | 'favorite',
    productId: number,
    quantity?: number,
  ) => {
    if (!session.user) {
      pending.current = { action, id: productId, quantity };
      pickPanel('account');
      return;
    }
    if (action === 'cart') {
      await setCartQuantity(
        productId,
        quantity ?? 1,
        panel !== 'cart'
          ? T('Cart updated.', 'កន្ត្រកត្រូវបានធ្វើបច្ចុប្បន្នភាព។')
          : undefined,
      );
    } else {
      await toggleFavorite(productId);
    }
  };

  const finishAuthSuccess = async (ok: boolean) => {
    if (!ok) return false;
    const queued = pending.current;
    pending.current = null;
    if (queued) {
      if (queued.action === 'cart') {
        await setCartQuantity(queued.id, queued.quantity ?? 1);
        pickPanel('cart');
      } else {
        await toggleFavorite(queued.id);
        pickPanel(null);
      }
    } else {
      pickPanel(null);
    }
    return true;
  };

  const handleGoogleSignIn = async () => finishAuthSuccess(await signIn(kh));
  const handleEmailSignIn = async (email: string, password: string) =>
    finishAuthSuccess(await signInEmail(email, password, kh));
  const handleEmailSignUp = async (input: {
    name: string;
    email: string;
    password: string;
    campusId?: string;
  }) => finishAuthSuccess(await signUpEmail(input, kh));
  const handleResetPassword = async (email: string) => resetPassword(email, kh);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await saveProfile(
      { name: profileName, campusId: profileCampusId },
      T('Profile saved.', 'បានរក្សាទុកប្រវត្តិរូប។'),
    );
  };

  const { categories, products, points, content, contentNodes } = store;
  const cms = createContentHelper(contentNodes, kh);

  const filtered = products
    .filter((product) => {
      const cat = categories.find((row) => row.id === product.categoryId);
      const matchesScope = all || category || query || product.featured;
      const matchesCategory = !category || String(product.categoryId) === category;
      const hay =
        `${product.name} ${product.khmer ?? ''} ${product.description} ${product.ingredients ?? ''} ${cat?.name ?? ''}`.toLowerCase();
      return matchesScope && matchesCategory && hay.includes(query.trim().toLowerCase());
    })
    .slice();

  if (sort === 'price') filtered.sort((a, b) => priceFor(a) - priceFor(b));
  if (sort === 'rating') filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  const cartCount = session.cart.reduce((sum, row) => sum + row.quantity, 0);
  const modePoints = points.filter((point) => point.mode === mode);
  const selectedPoint = modePoints.find((row) => String(row.id) === location);
  const cartRows = session.cart.map((row) => ({
    ...row,
    product: products.find((item) => item.id === row.id),
  }));
  const subtotal = cartRows.reduce(
    (sum, row) => sum + row.quantity * (row.product ? priceFor(row.product) : 0),
    0,
  );

  const panelTitle =
    panel &&
    {
      account: cms.title('modals.account.title', 'My account', 'គណនីរបស់ខ្ញុំ'),
      cart: cms.title('modals.cart.title', 'Your cart', 'កន្ត្រករបស់អ្នក'),
      orders: cms.title('modals.orders.title', 'My orders', 'ការបញ្ជាទិញ'),
      favorites: cms.title('modals.favorites.title', 'Favorites', 'ចំណូលចិត្ត'),
      promotion: cms.title('modals.promotion.title', 'Campus offers', 'ការផ្តល់ជូន'),
      location: T('Choose fulfillment', 'ជ្រើសរើសទីតាំង'),
      detail: chosen ? label(chosen) : T('Menu item', 'មុខម្ហូប'),
    }[panel];

  const renderCard = (item: Product) => (
    <ProductCard
      key={item.id}
      item={item}
      price={priceFor(item)}
      kh={kh}
      saved={session.favorites.includes(item.id)}
      busy={busy}
      detail={() => {
        setChosen(item);
        pickPanel('detail');
      }}
      favorite={() => {
        void runCustomerAction('favorite', item.id);
      }}
      add={() => {
        const currentQty = session.cart.find((row) => row.id === item.id)?.quantity ?? 0;
        void runCustomerAction('cart', item.id, Math.min(20, currentQty + 1));
      }}
    />
  );

  const fulfillmentSelector = (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {(['pickup', 'delivery'] as const).map((option) => (
          <button
            key={option}
            onClick={() => {
              setMode(option);
              setLocation('');
            }}
            aria-pressed={mode === option}
            className={`${uiClasses.lineButton} ${mode === option ? 'border-[#b78532] bg-[#f8edce] text-[#33240b] dark:bg-[#e8c264]' : ''}`}
          >
            <Icon name={option === 'pickup' ? 'bag' : 'truck'} size={18} />
            {option === 'pickup'
              ? T('Self pickup', 'ទៅយកផ្ទាល់')
              : T('Front desk', 'ដឹកដល់តុទទួលភ្ញៀវ')}
          </button>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        {T('Campus location', 'ទីតាំងក្នុងសាកលវិទ្យាល័យ')}
        <select
          className={`${uiClasses.inputClass} mt-1`}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
        >
          <option value="">{T('Choose a location', 'ជ្រើសរើសទីតាំង')}</option>
          {modePoints.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {label(p)}
              {p.feeCents ? ` · ${formatMoney(p.feeCents)}` : ''}
            </option>
          ))}
        </select>
      </label>
      {!modePoints.length && (
        <p className="text-sm">
          {T('No locations are currently available for this method.', 'មិនមានទីតាំងទេ។')}
        </p>
      )}
    </div>
  );

  return (
    <MainLayout
      brand={cms.title('global.brand', content?.brand || 'Campus Canteen', content?.brand || 'អាហារដ្ឋានសាកលវិទ្យាល័យ')}
      contentNodes={contentNodes}
      dark={dark}
      kh={kh}
      setKh={setKh}
      cartCount={cartCount}
      userName={session.user?.name ?? null}
      showSearch={showSearch}
      setShowSearch={setShowSearch}
      query={query}
      setQuery={setQuery}
      onClearCategory={() => setCategory('')}
      onExplore={() => {
        setAll(true);
        document.getElementById('menu')?.scrollIntoView({ block: 'start' });
      }}
      onResetHome={resetHome}
      onOpenPanel={pickPanel}
      onOpenAuth={(nextMode) => {
        setAuthMode(nextMode);
        pickPanel('account');
      }}
      onNavigateAdmin={onNavigateAdmin}
      notice={notice}
      errorBanner={!panel ? error : ''}
      onDismissToast={() => {
        setNotice('');
        setError('');
      }}
    >
      {cms.visible('home.hero') && (
        <section className="relative isolate min-h-[390px] overflow-hidden rounded-[30px] border border-white/25 bg-[#252019] text-[#fff8eb] shadow-[0_22px_54px_rgba(64,42,14,0.22)] sm:rounded-[36px]">
          <div className="absolute inset-0 -z-20 md:left-[34%]">
            <Artwork
              key={cms.image('home.hero', content?.heroUrl || '/canteen/hero.webp')}
              src={cms.image('home.hero', content?.heroUrl || '/canteen/hero.webp')}
              alt="Grilled chicken rice bowl with fresh herbs"
              hero
            />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#191510]/96 via-[#211a11]/82 to-[#201810]/20 md:via-[#211a11]/46 md:to-transparent" />
          <div className="relative flex min-h-[390px] max-w-[670px] flex-col justify-center px-6 py-9 sm:px-11 lg:px-14 lg:py-11">
            {cms.visible('home.hero.eyebrow') && (
              <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#ffe099]/40 bg-white/12 px-3.5 py-1.5 text-xs font-semibold tracking-[.12em] text-[#ffe5ac] uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl">
                <Icon name="spark" size={13} />
                {cms.title(
                  'home.hero.eyebrow',
                  content?.eyebrow || 'Freshly made on campus',
                  'ចម្អិនថ្មីៗក្នុងសាកលវិទ្យាល័យ',
                )}
              </div>
            )}
            <h1 className="font-display text-[clamp(2.45rem,4.9vw,4.7rem)] leading-[1.03] font-bold tracking-[-0.035em]">
              {cms.title(
                'home.hero.headline',
                content?.headline || 'Delicious Moments,',
                content?.headlineKhmer || 'ពេលវេលាដ៏ឆ្ងាញ់',
              )}
              <br />
              <span className="font-semibold text-[#f1cb76]">
                {cms.title(
                  'home.hero.accent',
                  content?.accent || 'Right on Campus.',
                  content?.accentKhmer || 'នៅក្នុងសាកលវិទ្យាល័យ។',
                )}
              </span>
            </h1>
            {cms.visible('home.hero.description') && (
              <p className="mt-5 max-w-[450px] text-sm leading-6 text-[#f3e9da]/92 sm:text-[15px]">
                {cms.body(
                  'home.hero.description',
                  content?.description ||
                    'Discover your favorite meals and drinks, order in seconds, and enjoy convenient campus pickup or front desk delivery.',
                  content?.descriptionKhmer ||
                    'រកមុខម្ហូប និងភេសជ្ជៈដែលអ្នកចូលចិត្ត ហើយជ្រើសរើសទៅយក ឬដឹកជញ្ជូនក្នុងសាកលវិទ្យាល័យ។',
                )}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {cms.visible('home.hero.cta_primary') && (
                <button className={uiClasses.goldButton} onClick={() => explore()}>
                  {cms.title('home.hero.cta_primary', 'Explore Menu', 'មើលម៉ឺនុយ')}
                  <Icon name="arrow" size={17} />
                </button>
              )}
              {cms.visible('home.hero.cta_secondary') && (
                <button
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/35 bg-white/14 px-4 py-2 text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl transition-all hover:bg-white/24"
                  onClick={() => pickPanel('orders')}
                >
                  <Icon name="clock" size={17} />
                  {cms.title('home.hero.cta_secondary', 'View My Orders', 'មើលការបញ្ជាទិញ')}
                </button>
              )}
            </div>
          </div>
          {cms.visible('home.hero.floating_badge') && (
            <div className="absolute right-6 bottom-6 hidden items-center gap-3 rounded-2xl border border-white/30 bg-[#1e170e]/52 px-4 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-2xl backdrop-saturate-150 md:flex">
              <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#f6dc93] to-[#dfb04e] text-[#3b290c]">
                <Icon name="bowl" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-[.1em] text-[#ffdfa0] uppercase">
                  {cms.title('home.hero.floating_badge', 'From the canteen', 'ពីអាហារដ្ឋាន')}
                </p>
                <p className="text-sm font-medium">
                  {cms.body('home.hero.floating_badge', 'Freshly prepared for you', 'រៀបចំថ្មីសម្រាប់អ្នក')}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {cms.visible('home.options') && (
        <section
          aria-label="Campus ordering options"
          className="glass-surface mt-5 grid overflow-hidden rounded-[26px] sm:grid-cols-3"
        >
          {[
            {
              key: 'home.options.pickup',
              icon: 'pin',
              title: cms.title('home.options.pickup', 'Self Pickup', 'ទៅយកផ្ទាល់'),
              sub: cms.body('home.options.pickup', 'Collect at a campus canteen', 'ទៅយកនៅអាហារដ្ឋាន'),
              click: () => {
                setMode('pickup');
                setLocation('');
                pickPanel('location');
              },
            },
            {
              key: 'home.options.delivery',
              icon: 'truck',
              title: cms.title('home.options.delivery', 'Front Desk Delivery', 'ដឹកដល់តុទទួលភ្ញៀវ'),
              sub: cms.body('home.options.delivery', 'Delivered to designated campus desks', 'ដឹកជញ្ជូនដល់ទីតាំងដែលបានកំណត់'),
              click: () => {
                setMode('delivery');
                setLocation('');
                pickPanel('location');
              },
            },
            {
              key: 'home.options.perks',
              icon: 'ticket',
              title: cms.title('home.options.perks', 'Campus Perks', 'អត្ថប្រយោជន៍'),
              sub: cms.body('home.options.perks', 'Special pricing for campus members', 'តម្លៃពិសេសសម្រាប់សមាជិក'),
              click: () => pickPanel('promotion'),
            },
          ]
            .filter((option) => cms.visible(option.key))
            .map((option) => (
              <button
                key={option.icon}
                onClick={option.click}
                className="flex min-w-0 items-center gap-3 border-b border-[#e9dfc9]/55 px-4 py-3.5 text-left transition-colors hover:bg-white/55 sm:border-r sm:border-b-0 sm:last:border-r-0 lg:px-5 dark:border-white/10 dark:hover:bg-white/8"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-[14px] border border-white/70 bg-[#f6ecd2]/80 text-[#805a1d] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md">
                  <Icon name={option.icon} size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{option.title}</span>
                  <span className="mt-0.5 block text-sm text-[#60584b] dark:text-[#d8ccb7]">
                    {option.sub}
                  </span>
                </span>
                <Icon className="shrink-0 text-[#866a35]" name="chevron" size={15} />
              </button>
            ))}
        </section>
      )}

      {cms.visible('home.categories') && (
        <section id="categories" className="mt-9 scroll-mt-24">
          <p className={uiClasses.sectionTag}>
            {cms.title('home.categories.tag', 'Find your flavor', 'ស្វែងរករសជាតិ')}
          </p>
          <h2 className="mt-1 font-display text-[clamp(1.85rem,3vw,2.5rem)] leading-tight font-bold tracking-[-0.03em]">
            {cms.title('home.categories.heading', 'Explore by Category', 'មើលតាមប្រភេទ')}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              aria-pressed={!category}
              onClick={() => explore()}
              className={`${uiClasses.lineButton} ${!category ? '!border-[#dfbe72]/90 !bg-gradient-to-b !from-[#f7e7ba]/90 !to-[#edd18a]/80 !text-[#4a3210]' : ''}`}
            >
              <Icon name="grid" size={18} />
              {cms.title('home.categories.all_label', 'All Items', 'ទាំងអស់')}
            </button>
            {categories.map((c) => (
              <button
                aria-pressed={category === String(c.id)}
                key={c.id}
                onClick={() => explore(true, String(c.id))}
                className={`${uiClasses.lineButton} ${category === String(c.id) ? '!border-[#dfbe72]/90 !bg-gradient-to-b !from-[#f7e7ba]/90 !to-[#edd18a]/80 !text-[#4a3210]' : ''}`}
              >
                <Icon
                  name={c.icon ?? 'bowl'}
                  size={18}
                  className="text-[#896022] dark:text-[#e8c264]"
                />
                {label(c)}
              </button>
            ))}
          </div>
        </section>
      )}

      {cms.visible('home.menu') && (
        <section id="menu" className="mt-9 scroll-mt-32">
          <p className={uiClasses.sectionTag}>
            {cms.title('home.menu.tag', 'The campus menu', 'ម៉ឺនុយសាកលវិទ្យាល័យ')}
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[clamp(1.85rem,3vw,2.5rem)] leading-tight font-bold tracking-[-0.03em]">
                {query
                  ? T('Search results', 'លទ្ធផលស្វែងរក')
                  : all
                    ? category
                      ? label(categories.find((c) => String(c.id) === category) ?? { name: 'Menu' })
                      : cms.title('home.menu.explore_heading', 'Explore the Menu', 'មើលម៉ឺនុយ')
                    : cms.title('home.menu.featured_heading', 'Campus Favorites', 'ម្ហូបពេញនិយម')}
              </h2>
              <p className="mt-1 text-sm text-[#625b50] dark:text-[#ddd1bc]">
                {all || query
                  ? `${filtered.length} ${T('menu items', 'មុខម្ហូប')}`
                  : cms.body(
                      'home.menu.featured_subtitle',
                      'The dishes and drinks our campus keeps coming back for.',
                      'ម្ហូប និងភេសជ្ជៈពេញនិយមនៅក្នុងសាកលវិទ្យាល័យ។',
                    )}
              </p>
            </div>
            {all || query ? (
              <select
                aria-label="Sort menu"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className={`${uiClasses.inputClass} !w-auto`}
              >
                <option value="">{T('Featured order', 'តាមលំដាប់')}</option>
                <option value="price">{T('Lowest price', 'តម្លៃទាបបំផុត')}</option>
                <option value="rating">{T('Highest rating', 'ពិន្ទុខ្ពស់បំផុត')}</option>
              </select>
            ) : (
              <button
                className={uiClasses.lineButton}
                onClick={() => explore()}
              >
                {cms.title('home.menu.view_all_cta', 'View Full Menu', 'មើលម៉ឺនុយទាំងមូល')}{' '}
                <Icon name="arrow" size={16} />
              </button>
            )}
          </div>

          {storeLoading ? (
            <div className="mt-5 grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="glass-surface h-72 animate-pulse rounded-[24px]"
                />
              ))}
            </div>
          ) : filtered.length ? (
            <div className="mt-5 grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {filtered.map(renderCard)}
            </div>
          ) : (
            <div className="glass-surface mt-5 rounded-3xl border-dashed p-8 text-center text-sm">
              {storeError
                ? 'The menu could not be loaded. Please try again shortly.'
                : T('No menu items to display here.', 'មិនមានមុខម្ហូបសម្រាប់បង្ហាញទេ។')}
            </div>
          )}
        </section>
      )}

      {cms.visible('home.promo') && (
        <section className="glass-surface mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[28px] !bg-[#f4e6c2]/68 p-6 text-[#352611] sm:px-8 dark:!bg-[#3a311d]/55 dark:text-[#fff6e2]">
          <div>
            <p className={uiClasses.sectionTag}>
              {cms.title('home.promo.tag', 'Campus perks', 'អត្ថប្រយោជន៍')}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
              {cms.title(
                'home.promo.title',
                content?.promotionTitle || 'Member pricing for campus accounts',
                'តម្លៃសមាជិកសម្រាប់គណនីសាកលវិទ្យាល័យ',
              )}
            </h2>
            <p className="mt-1 text-sm">
              {cms.body(
                'home.promo.body',
                content?.promotionText ||
                  'Sign in with your Google account and add your campus ID to save favorites, reorder quickly, and unlock verified member rates.',
                'ចូលប្រើដោយគណនី Google ហើយបញ្ចូលអត្តលេខសាកលវិទ្យាល័យ ដើម្បីរក្សាទុកចំណូលចិត្ត និងទទួលបានតម្លៃសមាជិក។',
              )}
            </p>
          </div>
          <button onClick={() => pickPanel('promotion')} className={uiClasses.goldButton}>
            {cms.title('home.promo.cta', 'See campus offers', 'មើលការផ្តល់ជូន')}
            <Icon name="arrow" size={17} />
          </button>
        </section>
      )}

      {panel && PANELS.includes(panel) && panelTitle && (
        <Modal
          title={panelTitle}
          dark={dark}
          close={() => {
            pending.current = null;
            pickPanel(null);
          }}
        >
          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-[#f9e3de] p-3 text-sm text-[#752919]">
              {error}
            </p>
          )}

          {panel === 'location' && (
            <>
              {fulfillmentSelector}
              <button onClick={() => pickPanel(null)} className={`${uiClasses.goldButton} mt-4`}>
                {T('Continue browsing', 'បន្តមើលម៉ឺនុយ')}
              </button>
            </>
          )}

          {panel === 'promotion' && (
            <div className="space-y-3">
              <p className="text-lg font-bold">
                {cms.title('home.promo.title', content?.promotionTitle || 'Member pricing', 'តម្លៃសមាជិក')}
              </p>
              <p className="text-sm leading-6">
                {cms.body(
                  'home.promo.body',
                  content?.promotionText ||
                    'Sign in with a verified campus account to see prices available to your account category.',
                  'ចូលប្រើគណនីដែលបានផ្ទៀងផ្ទាត់ដើម្បីមើលតម្លៃសមាជិក។',
                )}
              </p>
              <button
                className={uiClasses.goldButton}
                onClick={() => {
                  pickPanel(null);
                  explore();
                }}
              >
                {cms.title('home.hero.cta_primary', 'Explore Menu', 'មើលម៉ឺនុយ')}
              </button>
            </div>
          )}

          {panel === 'account' && (
            <div className="space-y-4">
              {session.user ? (
                <>
                  <div>
                    <p className="text-lg font-bold">{session.user.name}</p>
                    <p className="text-sm">
                      {session.user.email} ·{' '}
                      <span className="capitalize">{session.user.accountType}</span>
                    </p>
                    {session.user.accountType === 'guest' && (
                      <p className="mt-2 text-sm">
                        {cms.body(
                          'modals.account.guest_note',
                          'Campus pricing becomes available after an administrator verifies your campus ID.',
                          'តម្លៃសមាជិកនឹងអាចប្រើបានបន្ទាប់ពីអ្នកគ្រប់គ្រងផ្ទៀងផ្ទាត់អត្តលេខរបស់អ្នក។',
                        )}
                      </p>
                    )}
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-3 border-t border-[#e4dac8] pt-3 dark:border-white/15">
                    <label className="block text-sm font-semibold">
                      {T('Display name', 'ឈ្មោះបង្ហាញ')}
                      <input
                        className={`${uiClasses.inputClass} mt-1`}
                        value={profileName}
                        onChange={(event) => setProfileName(event.target.value)}
                        maxLength={80}
                        required
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      {T('Campus ID', 'អត្តលេខ')}
                      <input
                        className={`${uiClasses.inputClass} mt-1`}
                        value={profileCampusId}
                        onChange={(event) => setProfileCampusId(event.target.value)}
                        maxLength={40}
                        placeholder="e.g. STU-2026-0142"
                      />
                    </label>
                    <button disabled={busy} className={uiClasses.goldButton}>
                      {T('Save profile', 'រក្សាទុក')}
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-2">
                    <button
                      className={uiClasses.lineButton}
                      onClick={() => pickPanel('favorites')}
                    >
                      <Icon name="heart" size={17} />
                      {T('Favorites', 'ចំណូលចិត្ត')}
                    </button>
                    <button
                      className={uiClasses.lineButton}
                      onClick={() => pickPanel('orders')}
                    >
                      {T('My orders', 'ការបញ្ជាទិញ')}
                    </button>
                    {onNavigateAdmin && session.user.accountType === 'admin' && (
                      <button
                        className={uiClasses.goldButton}
                        onClick={() => {
                          pickPanel(null);
                          onNavigateAdmin();
                        }}
                      >
                        {cms.title('footer.admin_link', 'Admin Portal', 'ផ្ទាំងគ្រប់គ្រង')}
                      </button>
                    )}
                    <button
                      disabled={busy}
                      className={uiClasses.lineButton}
                      onClick={() => void signOutUser()}
                    >
                      {T('Sign out', 'ចាកចេញ')}
                    </button>
                  </div>
                </>
              ) : (
                <AuthForm
                  key={authMode}
                  initialMode={authMode}
                  kh={kh}
                  busy={busy}
                  showCampusId
                  prompt={
                    pending.current
                      ? T('Sign in or create an account to save your selection.', 'ចូល ឬបង្កើតគណនីដើម្បីរក្សាទុកជម្រើស។')
                      : cms.body(
                          'modals.account.signin_prompt',
                          'Sign in or create an account to save favorites, sync your cart, and place orders.',
                          'ចូលប្រើ ឬបង្កើតគណនីដើម្បីរក្សាទុកចំណូលចិត្ត និងបញ្ជាទិញ។',
                        )
                  }
                  onGoogle={handleGoogleSignIn}
                  onEmailSignIn={handleEmailSignIn}
                  onEmailSignUp={handleEmailSignUp}
                  onResetPassword={handleResetPassword}
                />
              )}

              <div className="flex flex-wrap gap-2 border-t border-[#e4dac8] pt-3 dark:border-white/15">
                <button
                  className={uiClasses.lineButton}
                  onClick={() => setDark(!dark)}
                  aria-pressed={dark}
                >
                  <Icon name={dark ? 'sun' : 'moon'} size={17} />
                  {dark ? T('Light mode', 'របៀបភ្លឺ') : T('Dark mode', 'របៀបងងឹត')}
                </button>
                <button className={uiClasses.lineButton} onClick={() => setKh(!kh)}>
                  <Icon name="globe" size={17} />
                  {kh ? 'English' : 'ភាសាខ្មែរ'}
                </button>
              </div>
            </div>
          )}

          {panel === 'detail' && chosen && (
            <div className="space-y-3">
              <div className="relative aspect-video overflow-hidden rounded-2xl">
                <Artwork
                  key={chosen.id}
                  src={chosen.imageUrl}
                  alt={chosen.name}
                />
              </div>
              <p className="text-sm">
                {kh ? chosen.descriptionKhmer || chosen.description : chosen.description}
              </p>
              {chosen.ingredients && (
                <p className="text-sm">
                  <strong>{T('Ingredients:', 'គ្រឿងផ្សំ៖')}</strong> {chosen.ingredients}
                </p>
              )}
              {chosen.allergens && (
                <p className="text-sm">
                  <strong>{T('Allergens:', 'អាលែហ្សី៖')}</strong> {chosen.allergens}
                </p>
              )}
              <p className="text-sm">
                {chosen.minutes} {T('min preparation', 'នាទីសម្រាប់រៀបចំ')}
              </p>
              <button
                disabled={busy}
                className={uiClasses.goldButton}
                onClick={() => {
                  const qty = session.cart.find((row) => row.id === chosen.id)?.quantity ?? 0;
                  void runCustomerAction('cart', chosen.id, Math.min(20, qty + 1));
                }}
              >
                <Icon name="plus" size={17} />
                {T('Add to cart', 'ដាក់ក្នុងកន្ត្រក')} · {formatMoney(priceFor(chosen))}
              </button>
            </div>
          )}

          {panel === 'favorites' && (
            <div className="grid gap-3 min-[480px]:grid-cols-2">
              {products.filter((item) => session.favorites.includes(item.id)).map(renderCard)}
              {!session.favorites.length && (
                <p className="text-sm">
                  {cms.title(
                    'modals.favorites.empty',
                    'Save a dish using the heart button.',
                    'ចុចប៊ូតុងបេះដូងដើម្បីរក្សាទុកម្ហូប។',
                  )}
                </p>
              )}
            </div>
          )}

          {panel === 'cart' && (
            <div className="space-y-4">
              {cartRows.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7dfd0] pb-2 dark:border-white/15"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold">
                      {row.product ? label(row.product) : 'Unavailable item'}
                    </p>
                    <p className="text-sm">
                      {row.product ? formatMoney(priceFor(row.product)) : 'Remove to continue'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      aria-label="Decrease quantity"
                      className={uiClasses.iconButton}
                      disabled={busy}
                      onClick={() => void runCustomerAction('cart', row.id, row.quantity - 1)}
                    >
                      <Icon name="minus" size={15} />
                    </button>
                    <span>{row.quantity}</span>
                    <button
                      aria-label="Increase quantity"
                      className={uiClasses.iconButton}
                      disabled={busy || row.quantity >= 20 || !row.product}
                      onClick={() => void runCustomerAction('cart', row.id, row.quantity + 1)}
                    >
                      <Icon name="plus" size={15} />
                    </button>
                  </div>
                </div>
              ))}

              {!cartRows.length ? (
                <>
                  <p className="text-sm">
                    {cms.title('modals.cart.empty', 'Your cart is empty.', 'កន្ត្រករបស់អ្នកទទេ។')}
                  </p>
                  <button
                    className={uiClasses.goldButton}
                    onClick={() => {
                      pickPanel(null);
                      explore();
                    }}
                  >
                    {T('Browse menu', 'មើលម៉ឺនុយ')}
                  </button>
                </>
              ) : (
                <>
                  {fulfillmentSelector}
                  <label className="block text-sm font-semibold">
                    {T('Order instructions', 'សេចក្តីណែនាំ')}
                    <textarea
                      maxLength={300}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      className={`${uiClasses.inputClass} mt-1`}
                    />
                  </label>
                  <div className="rounded-xl border border-[#e7dfcf] p-3 text-sm dark:border-white/15">
                    <strong>
                      {content?.cashEnabled
                        ? cms.title('modals.cart.payment_box', 'Cash at handover', 'បង់សាច់ប្រាក់ពេលទទួល')
                        : T('Cash ordering is currently closed.', 'ការបញ្ជាទិញជាសាច់ប្រាក់ត្រូវបានបិទ។')}
                    </strong>
                    <p className="mt-1">
                      {cms.body(
                        'modals.cart.payment_box',
                        'KHQR is not connected. No online payment will be requested.',
                        'KHQR មិនទាន់បានភ្ជាប់ទេ។',
                      )}
                    </p>
                  </div>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt>{T('Subtotal', 'តម្លៃសរុបរង')}</dt>
                      <dd>{formatMoney(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{T('Fulfillment fee', 'ថ្លៃសេវា')}</dt>
                      <dd>{formatMoney(selectedPoint?.feeCents ?? 0)}</dd>
                    </div>
                    <div className="flex justify-between pt-1 text-base font-bold">
                      <dt>{T('Total', 'សរុប')}</dt>
                      <dd>{formatMoney(subtotal + (selectedPoint?.feeCents ?? 0))}</dd>
                    </div>
                  </dl>
                  <button
                    className={`${uiClasses.goldButton} w-full`}
                    disabled={
                      busy ||
                      !selectedPoint ||
                      !content?.cashEnabled ||
                      cartRows.some((row) => !row.product)
                    }
                    onClick={() => {
                      if (!selectedPoint) return;
                      checkoutKey.current ||= crypto.randomUUID();
                      void checkout({
                        mode,
                        location: selectedPoint.id,
                        key: checkoutKey.current,
                        notes,
                      }).then((ok) => {
                        if (ok) {
                          checkoutKey.current = '';
                          setNotes('');
                          pickPanel('orders');
                        }
                      });
                    }}
                  >
                    {busy
                      ? T('Submitting…', 'កំពុងផ្ញើ…')
                      : cms.title('modals.cart.checkout_cta', 'Place cash order', 'បញ្ជាទិញ')}
                  </button>
                </>
              )}
            </div>
          )}

          {panel === 'orders' && (
            <div className="space-y-3">
              {session.user ? (
                <>
                  <button
                    className={uiClasses.lineButton}
                    onClick={() =>
                      void refreshSession().catch((failure: unknown) =>
                        setError(
                          failure instanceof Error
                            ? failure.message
                            : 'Could not refresh orders.',
                        ),
                      )
                    }
                  >
                    {T('Refresh orders', 'ផ្ទុកការបញ្ជាទិញឡើងវិញ')}
                  </button>
                  {!session.orders.length && (
                    <p className="text-sm">
                      {cms.title('modals.orders.empty', 'No orders yet.', 'មិនទាន់មានការបញ្ជាទិញទេ។')}
                    </p>
                  )}
                  {session.orders.map((order) => (
                    <details
                      key={order.reference}
                      className="rounded-xl border border-[#e7dfcf] px-3 dark:border-white/15"
                    >
                      <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">
                        {order.reference} · <span className="capitalize">{order.status}</span> ·{' '}
                        {formatMoney(order.totalCents)}
                      </summary>
                      <div className="space-y-2 pb-3 text-sm">
                        <p>
                          {order.locationName} · {order.mode} · Cash at handover
                        </p>
                        <ul>
                          {order.items.map((item, i) => (
                            <li key={i}>
                              {item.quantity} × {item.name}
                            </li>
                          ))}
                        </ul>
                        <ol className="border-l-2 border-[#d5af61] pl-3">
                          {(order.timeline ?? []).map((event, i) => (
                            <li key={i} className="py-1 capitalize">
                              {event.status} ·{' '}
                              {new Intl.DateTimeFormat(kh ? 'km-KH' : 'en', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                                timeZone: 'Asia/Phnom_Penh',
                              }).format(new Date(event.at))}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </details>
                  ))}
                </>
              ) : (
                <>
                  <p className="text-sm">
                    {cms.body(
                      'modals.orders.signin_prompt',
                      'Sign in to view your order history and track active orders.',
                      'ចូលប្រើដើម្បីមើល និងតាមដានការបញ្ជាទិញ។',
                    )}
                  </p>
                  <button
                    className={uiClasses.goldButton}
                    onClick={() => pickPanel('account')}
                  >
                    {T('Sign in', 'ចូលប្រើ')}
                  </button>
                </>
              )}
            </div>
          )}
        </Modal>
      )}
    </MainLayout>
  );
}
