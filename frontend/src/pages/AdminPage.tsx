import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { AuthForm } from '../components/AuthForm';
import { Icon } from '../components/Icon';
import {
  createContentNodeApi,
  deleteCampusPointApi,
  deleteCategoryApi,
  deleteContentNodeApi,
  deleteProductApi,
  fetchAdminOverview,
  saveCampusPointApi,
  saveCategoryApi,
  saveProductApi,
  updateAdminUserApi,
  updateCashEnabledApi,
  updateContentNodeApi,
  updateOrderStatusApi,
} from '../services/api';
import {
  auth,
  friendlyAuthError,
  logOut,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../services/firebase';
import {
  formatMoney,
  uiClasses,
  type AccountType,
  type AdminOrder,
  type AdminOverviewData,
  type CampusPoint,
  type ContentNode,
  type ContentNodeType,
  type FulfillmentMode,
  type MenuCategory,
  type Product,
} from '../types';

type AdminTab = 'tree' | 'menu' | 'locations' | 'orders' | 'users';

const NEXT_ORDER_STATUSES: Record<string, string[]> = {
  placed: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out for delivery', 'completed', 'cancelled'],
  'out for delivery': ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const NODE_TYPE_STYLE: Record<ContentNodeType, string> = {
  page: 'border-[#d6ab4c]/60 bg-[#f6e4b3]/80 text-[#4d330d] dark:border-[#e8c264]/40 dark:bg-[#e8c264]/20 dark:text-[#ffe4a0]',
  section:
    'border-[#8ca894]/50 bg-[#e2efe6]/80 text-[#22412c] dark:border-[#8ca894]/30 dark:bg-[#35523d]/45 dark:text-[#c7ead2]',
  field:
    'border-[#94a8c4]/45 bg-[#e6edf7]/80 text-[#213654] dark:border-[#94a8c4]/30 dark:bg-[#2c3f5a]/45 dark:text-[#cfe1fc]',
  item: 'border-[#c4a2b8]/45 bg-[#f4e8f0]/80 text-[#4c2440] dark:border-[#c4a2b8]/30 dark:bg-[#4e2d43]/45 dark:text-[#f2cde6]',
};

const EMPTY_DATA: AdminOverviewData = {
  contentNodes: [],
  categories: [],
  products: [],
  points: [],
  orders: [],
  users: [],
};

interface TreeEntry {
  node: ContentNode;
  depth: number;
  hasChildren: boolean;
}

export function AdminPage({ onBackToStore }: { onBackToStore: () => void }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [data, setData] = useState<AdminOverviewData>(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<AdminTab>('tree');

  // Content tree state
  const [treeSearch, setTreeSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creatingChildOf, setCreatingChildOf] = useState<number | null | 'root'>(null);
  const [confirmDeleteNodeId, setConfirmDeleteNodeId] = useState<number | null>(null);

  const [nodeForm, setNodeForm] = useState({
    parentId: '' as string,
    pageSlug: 'home',
    nodeKey: '',
    nodeType: 'field' as ContentNodeType,
    label: '',
    titleEn: '',
    titleKm: '',
    bodyEn: '',
    bodyKm: '',
    imageUrl: '',
    linkUrl: '',
    sortOrder: 0,
    isActive: true,
  });

  // Menu editors
  const [editingCategoryId, setEditingCategoryId] = useState<number | null | 'new'>(null);
  const [catForm, setCatForm] = useState({
    slug: '',
    name: '',
    khmer: '',
    icon: 'bowl',
    sortOrder: 0,
    active: true,
  });

  const [editingProductId, setEditingProductId] = useState<number | null | 'new'>(null);
  const [prodForm, setProdForm] = useState({
    slug: '',
    categoryId: '',
    name: '',
    khmer: '',
    imageUrl: '',
    description: '',
    descriptionKhmer: '',
    ingredients: '',
    allergens: '',
    priceDollars: '2.50',
    studentDollars: '',
    lecturerDollars: '',
    securityDollars: '',
    staffDollars: '',
    minutes: 8,
    rating: '4.8',
    badge: '',
    sortOrder: 0,
    featured: false,
    active: true,
  });

  // Campus point editor
  const [editingPointId, setEditingPointId] = useState<number | null | 'new'>(null);
  const [pointForm, setPointForm] = useState({
    slug: '',
    name: '',
    khmer: '',
    mode: 'pickup' as FulfillmentMode,
    feeDollars: '0.00',
    active: true,
  });

  const flash = (msg: string) => {
    setError('');
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3200);
  };

  const loadOverview = useCallback(async (preserveSelection = true) => {
    setLoading(true);
    setAccessError('');
    try {
      const next = await fetchAdminOverview();
      setData(next);
      // Expand root pages & sections by default on first load
      setExpanded((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const init: Record<number, boolean> = {};
        for (const node of next.contentNodes) {
          if (node.nodeType === 'page' || node.nodeType === 'section') {
            init[node.id] = true;
          }
        }
        return init;
      });
      if (!preserveSelection || !next.contentNodes.some((n) => n.id === selectedId)) {
        const first = next.contentNodes[0];
        if (first) setSelectedId(first.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load admin workspace.';
      setAccessError(msg);
      setData(EMPTY_DATA);
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void loadOverview(false);
      } else {
        setData(EMPTY_DATA);
        setAccessError('');
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedNode = useMemo(
    () => data.contentNodes.find((n) => n.id === selectedId) ?? null,
    [data.contentNodes, selectedId],
  );

  useEffect(() => {
    if (creatingChildOf !== null) return;
    if (!selectedNode) return;
    setNodeForm({
      parentId: selectedNode.parentId !== null ? String(selectedNode.parentId) : '',
      pageSlug: selectedNode.pageSlug,
      nodeKey: selectedNode.nodeKey,
      nodeType: selectedNode.nodeType,
      label: selectedNode.label,
      titleEn: selectedNode.titleEn ?? '',
      titleKm: selectedNode.titleKm ?? '',
      bodyEn: selectedNode.bodyEn ?? '',
      bodyKm: selectedNode.bodyKm ?? '',
      imageUrl: selectedNode.imageUrl ?? '',
      linkUrl: selectedNode.linkUrl ?? '',
      sortOrder: selectedNode.sortOrder,
      isActive: selectedNode.isActive,
    });
    setConfirmDeleteNodeId(null);
  }, [selectedNode, creatingChildOf]);

  const startCreateChild = (parent: ContentNode | null) => {
    setCreatingChildOf(parent ? parent.id : 'root');
    setSelectedId(null);
    setConfirmDeleteNodeId(null);
    setError('');
    setNodeForm({
      parentId: parent ? String(parent.id) : '',
      pageSlug: parent ? parent.pageSlug : 'home',
      nodeKey: parent ? `${parent.nodeKey.replace(/^page\./, '')}.new_item` : 'page.new_page',
      nodeType: parent
        ? parent.nodeType === 'page'
          ? 'section'
          : 'field'
        : 'page',
      label: '',
      titleEn: '',
      titleKm: '',
      bodyEn: '',
      bodyKm: '',
      imageUrl: '',
      linkUrl: '',
      sortOrder:
        data.contentNodes.filter((n) => n.parentId === (parent?.id ?? null)).length + 1,
      isActive: true,
    });
  };

  const treeEntries = useMemo<TreeEntry[]>(() => {
    const byParent = new Map<number | null, ContentNode[]>();
    for (const node of data.contentNodes) {
      const list = byParent.get(node.parentId) ?? [];
      list.push(node);
      byParent.set(node.parentId, list);
    }
    for (const list of byParent.values()) {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    }

    const term = treeSearch.trim().toLowerCase();
    const out: TreeEntry[] = [];

    const matchesSelfOrDescendant = (node: ContentNode): boolean => {
      if (!term) return true;
      const hay =
        `${node.label} ${node.nodeKey} ${node.titleEn ?? ''} ${node.titleKm ?? ''} ${node.bodyEn ?? ''}`.toLowerCase();
      if (hay.includes(term)) return true;
      const kids = byParent.get(node.id) ?? [];
      return kids.some(matchesSelfOrDescendant);
    };

    const walk = (parentId: number | null, depth: number) => {
      const siblings = byParent.get(parentId) ?? [];
      for (const node of siblings) {
        if (!matchesSelfOrDescendant(node)) continue;
        const kids = byParent.get(node.id) ?? [];
        out.push({ node, depth, hasChildren: kids.length > 0 });
        if (kids.length > 0 && (term || expanded[node.id])) {
          walk(node.id, depth + 1);
        }
      }
    };

    walk(null, 0);
    return out;
  }, [data.contentNodes, expanded, treeSearch]);

  const handleSaveNode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        parentId: nodeForm.parentId ? Number(nodeForm.parentId) : null,
        pageSlug: nodeForm.pageSlug.trim().toLowerCase(),
        nodeKey: nodeForm.nodeKey.trim().toLowerCase(),
        nodeType: nodeForm.nodeType,
        label: nodeForm.label.trim(),
        titleEn: nodeForm.titleEn.trim() || null,
        titleKm: nodeForm.titleKm.trim() || null,
        bodyEn: nodeForm.bodyEn.trim() || null,
        bodyKm: nodeForm.bodyKm.trim() || null,
        imageUrl: nodeForm.imageUrl.trim() || null,
        linkUrl: nodeForm.linkUrl.trim() || null,
        sortOrder: Number(nodeForm.sortOrder) || 0,
        isActive: nodeForm.isActive,
      };
      if (creatingChildOf !== null) {
        const res = await createContentNodeApi(payload);
        setCreatingChildOf(null);
        await loadOverview(true);
        setSelectedId(res.node.id);
        if (res.node.parentId !== null) {
          setExpanded((prev) => ({ ...prev, [res.node.parentId!]: true }));
        }
        flash('Content node added.');
      } else if (selectedId !== null) {
        await updateContentNodeApi(selectedId, payload);
        await loadOverview(true);
        flash('Changes saved to database.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save content node.');
    } finally {
      setBusy(false);
    }
  };

  const handleReorderNode = async (node: ContentNode, direction: -1 | 1) => {
    if (busy) return;
    const siblings = data.contentNodes
      .filter((n) => n.parentId === node.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    const index = siblings.findIndex((s) => s.id === node.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= siblings.length) return;
    const swapTarget = siblings[targetIndex];
    setBusy(true);
    setError('');
    try {
      const aOrder = swapTarget.sortOrder === node.sortOrder ? targetIndex + 1 : swapTarget.sortOrder;
      const bOrder = swapTarget.sortOrder === node.sortOrder ? index + 1 : node.sortOrder;
      await Promise.all([
        updateContentNodeApi(node.id, { sortOrder: aOrder }),
        updateContentNodeApi(swapTarget.id, { sortOrder: bOrder }),
      ]);
      await loadOverview(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not reorder node.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNode = async (id: number) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await deleteContentNodeApi(id);
      setConfirmDeleteNodeId(null);
      setSelectedId(null);
      await loadOverview(false);
      flash('Node deleted.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete node.');
    } finally {
      setBusy(false);
    }
  };

  const openCategoryEditor = (cat: MenuCategory | null) => {
    if (cat) {
      setEditingCategoryId(cat.id);
      setCatForm({
        slug: cat.slug,
        name: cat.name,
        khmer: cat.khmer ?? '',
        icon: cat.icon,
        sortOrder: cat.sortOrder ?? 0,
        active: cat.active ?? true,
      });
    } else {
      setEditingCategoryId('new');
      setCatForm({
        slug: '',
        name: '',
        khmer: '',
        icon: 'bowl',
        sortOrder: data.categories.length + 1,
        active: true,
      });
    }
  };

  const handleSaveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || editingCategoryId === null) return;
    setBusy(true);
    setError('');
    try {
      await saveCategoryApi(editingCategoryId === 'new' ? null : editingCategoryId, {
        slug: catForm.slug.trim().toLowerCase(),
        name: catForm.name.trim(),
        khmer: catForm.khmer.trim() || null,
        icon: catForm.icon.trim() || 'bowl',
        sortOrder: Number(catForm.sortOrder) || 0,
        active: catForm.active,
      });
      setEditingCategoryId(null);
      await loadOverview(true);
      flash('Category saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
    } finally {
      setBusy(false);
    }
  };

  const centsToDollars = (cents: number | null | undefined) =>
    cents === null || cents === undefined ? '' : (cents / 100).toFixed(2);
  const dollarsToCents = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed) || parsed < 0) return null;
    return Math.round(parsed * 100);
  };

  const openProductEditor = (prod: Product | null) => {
    if (prod) {
      setEditingProductId(prod.id);
      setProdForm({
        slug: prod.slug,
        categoryId: String(prod.categoryId),
        name: prod.name,
        khmer: prod.khmer ?? '',
        imageUrl: prod.imageUrl ?? '',
        description: prod.description,
        descriptionKhmer: prod.descriptionKhmer ?? '',
        ingredients: prod.ingredients ?? '',
        allergens: prod.allergens ?? '',
        priceDollars: centsToDollars(prod.priceCents) || '0.00',
        studentDollars: centsToDollars(prod.studentCents),
        lecturerDollars: centsToDollars(prod.lecturerCents),
        securityDollars: centsToDollars(prod.securityCents),
        staffDollars: centsToDollars(prod.staffCents),
        minutes: prod.minutes,
        rating: prod.rating !== null ? String(prod.rating) : '',
        badge: prod.badge ?? '',
        sortOrder: prod.sortOrder ?? 0,
        featured: prod.featured,
        active: prod.active ?? true,
      });
    } else {
      setEditingProductId('new');
      setProdForm({
        slug: '',
        categoryId: data.categories[0] ? String(data.categories[0].id) : '',
        name: '',
        khmer: '',
        imageUrl: '',
        description: '',
        descriptionKhmer: '',
        ingredients: '',
        allergens: '',
        priceDollars: '2.50',
        studentDollars: '2.00',
        lecturerDollars: '',
        securityDollars: '',
        staffDollars: '',
        minutes: 8,
        rating: '4.8',
        badge: '',
        sortOrder: data.products.length + 1,
        featured: false,
        active: true,
      });
    }
  };

  const handleSaveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || editingProductId === null) return;
    setBusy(true);
    setError('');
    try {
      const priceCents = dollarsToCents(prodForm.priceDollars);
      if (priceCents === null) throw new Error('Enter a valid guest price.');
      await saveProductApi(editingProductId === 'new' ? null : editingProductId, {
        slug: prodForm.slug.trim().toLowerCase(),
        categoryId: Number(prodForm.categoryId),
        name: prodForm.name.trim(),
        khmer: prodForm.khmer.trim() || null,
        imageUrl: prodForm.imageUrl.trim() || null,
        description: prodForm.description.trim(),
        descriptionKhmer: prodForm.descriptionKhmer.trim() || null,
        ingredients: prodForm.ingredients.trim() || null,
        allergens: prodForm.allergens.trim() || null,
        priceCents,
        studentCents: dollarsToCents(prodForm.studentDollars),
        lecturerCents: dollarsToCents(prodForm.lecturerDollars),
        securityCents: dollarsToCents(prodForm.securityDollars),
        staffCents: dollarsToCents(prodForm.staffDollars),
        minutes: Number(prodForm.minutes) || 5,
        rating: prodForm.rating.trim() ? Number(prodForm.rating) : null,
        badge: prodForm.badge.trim() || null,
        sortOrder: Number(prodForm.sortOrder) || 0,
        featured: prodForm.featured,
        active: prodForm.active,
      });
      setEditingProductId(null);
      await loadOverview(true);
      flash('Menu item saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save menu item.');
    } finally {
      setBusy(false);
    }
  };

  const openPointEditor = (point: CampusPoint | null) => {
    if (point) {
      setEditingPointId(point.id);
      setPointForm({
        slug: point.slug,
        name: point.name,
        khmer: point.khmer ?? '',
        mode: point.mode,
        feeDollars: centsToDollars(point.feeCents) || '0.00',
        active: point.active ?? true,
      });
    } else {
      setEditingPointId('new');
      setPointForm({
        slug: '',
        name: '',
        khmer: '',
        mode: 'pickup',
        feeDollars: '0.00',
        active: true,
      });
    }
  };

  const handleSavePoint = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || editingPointId === null) return;
    setBusy(true);
    setError('');
    try {
      const feeCents = dollarsToCents(pointForm.feeDollars) ?? 0;
      await saveCampusPointApi(editingPointId === 'new' ? null : editingPointId, {
        slug: pointForm.slug.trim().toLowerCase(),
        name: pointForm.name.trim(),
        khmer: pointForm.khmer.trim() || null,
        mode: pointForm.mode,
        feeCents,
        active: pointForm.active,
      });
      setEditingPointId(null);
      await loadOverview(true);
      flash('Location saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save location.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceOrder = async (order: AdminOrder, status: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await updateOrderStatusApi(order.id, status);
      await loadOverview(true);
      flash(`Order ${order.reference} updated to ${status}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setBusy(false);
    }
  };

  const handleUserChange = async (
    userId: number,
    patch: { accountType?: AccountType; suspended?: boolean },
  ) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await updateAdminUserApi(userId, patch);
      await loadOverview(true);
      flash('Account updated.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${dark ? 'campus-dark' : ''} glass-canvas min-h-screen text-[#1f1b15] dark:text-[#fff9ef]`}>
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/56 shadow-[0_8px_32px_rgba(86,56,20,0.06)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/12 dark:bg-[#171814]/65">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-[13px] border border-[#f5dfa0]/80 bg-gradient-to-br from-[#f4dc8e] to-[#d8aa4d] text-[#342610] shadow-[0_6px_18px_rgba(184,132,34,0.25),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Icon name="brand" size={19} />
            </span>
            <div>
              <p className="text-sm font-bold tracking-[.06em] uppercase">Campus Canteen Admin</p>
              <p className="text-xs text-[#6f5a30] dark:text-[#ead097]">
                Hierarchical Content &amp; Operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              className={uiClasses.iconButton}
              aria-label="Toggle color theme"
              onClick={() => setDark((d) => !d)}
            >
              <Icon name={dark ? 'sun' : 'moon'} size={17} />
            </button>
            <button className={uiClasses.lineButton} onClick={onBackToStore}>
              <Icon name="arrow" size={16} className="rotate-180" />
              Storefront
            </button>
            {firebaseUser && (
              <button
                className={uiClasses.lineButton}
                onClick={() => void logOut()}
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
        {!authReady ? (
          <div className="glass-surface mx-auto mt-16 max-w-md rounded-3xl p-8 text-center text-sm">
            Loading workspace…
          </div>
        ) : !firebaseUser ? (
          <div className="glass-surface mx-auto mt-12 max-w-md rounded-[30px] p-7 sm:p-8">
            <h1 className="text-center font-display text-2xl font-bold tracking-[-0.025em]">
              Admin Sign In
            </h1>
            {error && (
              <p role="alert" className="mt-3 rounded-xl bg-[#f9e3de] px-3.5 py-2.5 text-sm text-[#752919]">
                {error}
              </p>
            )}
            <div className="mt-4">
              <AuthForm
                busy={busy}
                prompt="Sign in with your authorized administrator account (or create an account) to manage pages, menu items, and campus orders."
                onGoogle={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await signInWithGoogle();
                    return true;
                  } catch (err: unknown) {
                    setError(friendlyAuthError(err));
                    return false;
                  } finally {
                    setBusy(false);
                  }
                }}
                onEmailSignIn={async (email, password) => {
                  setBusy(true);
                  setError('');
                  try {
                    await signInWithEmail(email, password);
                    return true;
                  } catch (err: unknown) {
                    setError(friendlyAuthError(err));
                    return false;
                  } finally {
                    setBusy(false);
                  }
                }}
                onEmailSignUp={async (input) => {
                  setBusy(true);
                  setError('');
                  try {
                    await signUpWithEmail({
                      name: input.name,
                      email: input.email,
                      password: input.password,
                    });
                    return true;
                  } catch (err: unknown) {
                    setError(friendlyAuthError(err));
                    return false;
                  } finally {
                    setBusy(false);
                  }
                }}
                onResetPassword={async (email) => {
                  setBusy(true);
                  setError('');
                  try {
                    await requestPasswordReset(email);
                    return true;
                  } catch (err: unknown) {
                    setError(friendlyAuthError(err));
                    return false;
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </div>
          </div>
        ) : accessError ? (
          <div className="glass-surface mx-auto mt-16 max-w-lg rounded-[30px] p-8 text-center">
            <h1 className="font-display text-2xl font-bold">Access Restricted</h1>
            <p className="mt-2 text-sm text-[#6b4d2a] dark:text-[#efd5a5]">{accessError}</p>
            <p className="mt-2 text-xs text-[#6f6454] dark:text-[#cbbda5]">
              Signed in as {firebaseUser.email}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button className={uiClasses.lineButton} onClick={onBackToStore}>
                Return to Menu
              </button>
              <button className={uiClasses.goldButton} onClick={() => void loadOverview(false)}>
                Retry
              </button>
            </div>
          </div>
        ) : (
          <>
            {(error || notice) && (
              <div
                role={error ? 'alert' : 'status'}
                className={`mb-4 rounded-2xl border px-4 py-3 text-sm backdrop-blur-xl ${
                  error
                    ? 'border-[#e8b4aa] bg-[#f9e3de]/90 text-[#752919]'
                    : 'border-[#c5decb] bg-[#e6f3ea]/90 text-[#1d4429]'
                }`}
              >
                {error || notice}
              </div>
            )}

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1 rounded-full border border-white/70 bg-white/45 p-1 backdrop-blur-xl dark:border-white/12 dark:bg-white/[0.06]">
                {(
                  [
                    { id: 'tree', label: `Content Tree (${data.contentNodes.length})` },
                    { id: 'menu', label: `Menu (${data.products.length})` },
                    { id: 'locations', label: `Locations (${data.points.length})` },
                    { id: 'orders', label: `Orders (${data.orders.length})` },
                    { id: 'users', label: `Users (${data.users.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setError('');
                    }}
                    className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-all ${
                      tab === item.id
                        ? 'border border-[#ead49a]/80 bg-gradient-to-b from-[#f8eccb]/95 to-[#efd89b]/85 text-[#4e3410] shadow-sm'
                        : 'text-[#4e4638] hover:bg-white/60 dark:text-[#e6dccb] dark:hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                className={uiClasses.lineButton}
                disabled={loading || busy}
                onClick={() => void loadOverview(true)}
              >
                Refresh
              </button>
            </div>

            {/* ================= HIERARCHY CONTENT TREE ================= */}
            {tab === 'tree' && (
              <div className="grid gap-5 lg:grid-cols-[minmax(320px,430px)_1fr]">
                <section className="glass-surface flex max-h-[78vh] flex-col rounded-[28px] p-4">
                  <div className="flex items-center justify-between gap-2 pb-3">
                    <h2 className="text-base font-bold">Page Hierarchy</h2>
                    <button
                      className="rounded-xl border border-[#dfbe72]/80 bg-[#f6e8c2]/85 px-3 py-1.5 text-xs font-bold text-[#4a3210] transition-all hover:brightness-105"
                      onClick={() => startCreateChild(null)}
                    >
                      + Root Page
                    </button>
                  </div>

                  <input
                    type="search"
                    className={`${uiClasses.inputClass} mb-2`}
                    placeholder="Filter pages, sections, or fields…"
                    value={treeSearch}
                    onChange={(event) => setTreeSearch(event.target.value)}
                  />

                  <div className="mb-3 flex gap-2 text-xs">
                    <button
                      className="font-semibold text-[#7a5610] hover:underline dark:text-[#e8c264]"
                      onClick={() => {
                        const allOpen: Record<number, boolean> = {};
                        for (const n of data.contentNodes) allOpen[n.id] = true;
                        setExpanded(allOpen);
                      }}
                    >
                      Expand all
                    </button>
                    <button
                      className="font-semibold text-[#7a5610] hover:underline dark:text-[#e8c264]"
                      onClick={() => setExpanded({})}
                    >
                      Collapse all
                    </button>
                  </div>

                  <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                    {treeEntries.map(({ node, depth, hasChildren }) => {
                      const isSelected = creatingChildOf === null && selectedId === node.id;
                      return (
                        <div
                          key={node.id}
                          style={{ paddingLeft: `${depth * 18}px` }}
                          className="group"
                        >
                          <div
                            className={`flex items-center gap-1.5 rounded-2xl border px-2 py-1.5 text-sm transition-all ${
                              isSelected
                                ? 'border-[#dfbe72] bg-[#f8eccb]/85 text-[#33220b] shadow-sm dark:bg-[#e8c264]/22 dark:text-[#fff7e2]'
                                : 'border-transparent hover:bg-white/60 dark:hover:bg-white/8'
                            }`}
                          >
                            {hasChildren ? (
                              <button
                                aria-label={expanded[node.id] ? 'Collapse' : 'Expand'}
                                className="grid size-6 shrink-0 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                                onClick={() =>
                                  setExpanded((prev) => ({
                                    ...prev,
                                    [node.id]: !prev[node.id],
                                  }))
                                }
                              >
                                <Icon
                                  name="chevron"
                                  size={13}
                                  className={`transition-transform ${expanded[node.id] ? 'rotate-90' : ''}`}
                                />
                              </button>
                            ) : (
                              <span className="inline-block size-6 shrink-0" />
                            )}

                            <button
                              className="min-w-0 flex-1 text-left"
                              onClick={() => {
                                setCreatingChildOf(null);
                                setSelectedId(node.id);
                              }}
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`size-2 shrink-0 rounded-full ${
                                    node.isActive ? 'bg-[#2f8b52]' : 'bg-[#b3a58f]'
                                  }`}
                                />
                                <span className="truncate font-semibold">{node.label}</span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 pl-3.5 text-[11px] opacity-75">
                                <span
                                  className={`rounded-md border px-1.5 py-0 font-bold uppercase ${NODE_TYPE_STYLE[node.nodeType]}`}
                                >
                                  {node.nodeType}
                                </span>
                                <span className="truncate font-mono">{node.nodeKey}</span>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                              <button
                                title="Move up"
                                className="grid size-6 place-items-center rounded-lg hover:bg-black/8 dark:hover:bg-white/15"
                                onClick={() => void handleReorderNode(node, -1)}
                              >
                                ↑
                              </button>
                              <button
                                title="Move down"
                                className="grid size-6 place-items-center rounded-lg hover:bg-black/8 dark:hover:bg-white/15"
                                onClick={() => void handleReorderNode(node, 1)}
                              >
                                ↓
                              </button>
                              <button
                                title="Add child node"
                                className="grid size-6 place-items-center rounded-lg font-bold hover:bg-[#e8c264]/40"
                                onClick={() => startCreateChild(node)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {!treeEntries.length && (
                      <p className="p-4 text-center text-sm opacity-70">
                        No content nodes match this filter.
                      </p>
                    )}
                  </div>
                </section>

                <section className="glass-surface rounded-[28px] p-5 sm:p-6">
                  {creatingChildOf === null && !selectedNode ? (
                    <div className="py-16 text-center text-sm opacity-75">
                      Select a node from the hierarchy tree to edit its English &amp; Khmer content, visibility, or placement.
                    </div>
                  ) : (
                    <form onSubmit={handleSaveNode} className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4dac8]/70 pb-3 dark:border-white/12">
                        <div>
                          <p className={uiClasses.sectionTag}>
                            {creatingChildOf !== null ? 'New Hierarchy Node' : 'Edit Content Node'}
                          </p>
                          <h2 className="font-display text-xl font-bold">
                            {creatingChildOf !== null
                              ? 'Add Child / Root Block'
                              : selectedNode?.label}
                          </h2>
                        </div>
                        {creatingChildOf === null && selectedNode && (
                          <button
                            type="button"
                            className="rounded-xl border border-[#dfbe72]/80 bg-[#f6e8c2]/80 px-3 py-1.5 text-xs font-bold text-[#4a3210]"
                            onClick={() => startCreateChild(selectedNode)}
                          >
                            + Add Child Here
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Display Label
                          <input
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.label}
                            onChange={(e) => setNodeForm({ ...nodeForm, label: e.target.value })}
                            required
                            maxLength={120}
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Node Key
                          <input
                            className={`${uiClasses.inputClass} mt-1 font-mono text-xs font-normal normal-case tracking-normal`}
                            value={nodeForm.nodeKey}
                            onChange={(e) => setNodeForm({ ...nodeForm, nodeKey: e.target.value })}
                            required
                            placeholder="home.hero.headline"
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Parent Node
                          <select
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.parentId}
                            onChange={(e) => setNodeForm({ ...nodeForm, parentId: e.target.value })}
                          >
                            <option value="">(Root Level)</option>
                            {data.contentNodes
                              .filter((n) => n.id !== selectedId)
                              .map((n) => (
                                <option key={n.id} value={String(n.id)}>
                                  {n.label} ({n.nodeKey})
                                </option>
                              ))}
                          </select>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block text-xs font-bold uppercase tracking-wider">
                            Type
                            <select
                              className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                              value={nodeForm.nodeType}
                              onChange={(e) =>
                                setNodeForm({
                                  ...nodeForm,
                                  nodeType: e.target.value as ContentNodeType,
                                })
                              }
                            >
                              <option value="page">Page</option>
                              <option value="section">Section</option>
                              <option value="field">Field</option>
                              <option value="item">Item</option>
                            </select>
                          </label>
                          <label className="block text-xs font-bold uppercase tracking-wider">
                            Page Slug
                            <input
                              className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                              value={nodeForm.pageSlug}
                              onChange={(e) =>
                                setNodeForm({ ...nodeForm, pageSlug: e.target.value })
                              }
                              required
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Title (English)
                          <input
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.titleEn}
                            onChange={(e) => setNodeForm({ ...nodeForm, titleEn: e.target.value })}
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Title (ភាសាខ្មែរ · Hanuman)
                          <input
                            lang="km"
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.titleKm}
                            onChange={(e) => setNodeForm({ ...nodeForm, titleKm: e.target.value })}
                          />
                        </label>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Body Text (English)
                          <textarea
                            rows={3}
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.bodyEn}
                            onChange={(e) => setNodeForm({ ...nodeForm, bodyEn: e.target.value })}
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Body Text (ភាសាខ្មែរ · Hanuman)
                          <textarea
                            lang="km"
                            rows={3}
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.bodyKm}
                            onChange={(e) => setNodeForm({ ...nodeForm, bodyKm: e.target.value })}
                          />
                        </label>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Image URL
                          <input
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.imageUrl}
                            placeholder="/canteen/hero.webp"
                            onChange={(e) => setNodeForm({ ...nodeForm, imageUrl: e.target.value })}
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Link URL
                          <input
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.linkUrl}
                            placeholder="/menu or https://..."
                            onChange={(e) => setNodeForm({ ...nodeForm, linkUrl: e.target.value })}
                          />
                        </label>
                        <label className="block text-xs font-bold uppercase tracking-wider">
                          Sort Order
                          <input
                            type="number"
                            className={`${uiClasses.inputClass} mt-1 font-normal normal-case tracking-normal`}
                            value={nodeForm.sortOrder}
                            onChange={(e) =>
                              setNodeForm({ ...nodeForm, sortOrder: Number(e.target.value) })
                            }
                          />
                        </label>
                      </div>

                      <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm font-semibold">
                        <input
                          type="checkbox"
                          className="size-4 accent-[#d8a740]"
                          checked={nodeForm.isActive}
                          onChange={(e) => setNodeForm({ ...nodeForm, isActive: e.target.checked })}
                        />
                        Visible on storefront (hiding a page or section hides its children)
                      </label>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4dac8]/70 pt-4 dark:border-white/12">
                        <div className="flex flex-wrap gap-2">
                          <button type="submit" disabled={busy} className={uiClasses.goldButton}>
                            {creatingChildOf !== null ? 'Create Node' : 'Save Changes'}
                          </button>
                          {creatingChildOf !== null && (
                            <button
                              type="button"
                              className={uiClasses.lineButton}
                              onClick={() => {
                                setCreatingChildOf(null);
                                if (data.contentNodes[0]) setSelectedId(data.contentNodes[0].id);
                              }}
                            >
                              Cancel
                            </button>
                          )}
                        </div>

                        {creatingChildOf === null && selectedNode && (
                          confirmDeleteNodeId === selectedNode.id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#8c2d19]">
                                Delete node &amp; children?
                              </span>
                              <button
                                type="button"
                                disabled={busy}
                                className="rounded-xl bg-[#b43c24] px-3 py-2 text-xs font-bold text-white"
                                onClick={() => void handleDeleteNode(selectedNode.id)}
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                className={uiClasses.lineButton}
                                onClick={() => setConfirmDeleteNodeId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="rounded-xl px-3 py-2 text-sm font-semibold text-[#9a3520] hover:bg-[#f9e3de]/70 dark:text-[#ffb4a4] dark:hover:bg-white/10"
                              onClick={() => setConfirmDeleteNodeId(selectedNode.id)}
                            >
                              Delete
                            </button>
                          )
                        )}
                      </div>
                    </form>
                  )}
                </section>
              </div>
            )}

            {/* ================= MENU & CATEGORIES ================= */}
            {tab === 'menu' && (
              <div className="space-y-6">
                <section className="glass-surface rounded-[28px] p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-xl font-bold">Categories</h2>
                    <button className={uiClasses.goldButton} onClick={() => openCategoryEditor(null)}>
                      + Add Category
                    </button>
                  </div>

                  {editingCategoryId !== null && (
                    <form
                      onSubmit={handleSaveCategory}
                      className="mb-4 grid gap-3 rounded-2xl border border-[#dfbe72]/60 bg-white/50 p-4 sm:grid-cols-3 dark:bg-white/5"
                    >
                      <input
                        className={uiClasses.inputClass}
                        placeholder="slug (e.g. breakfast)"
                        value={catForm.slug}
                        onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                        required
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Name (English)"
                        value={catForm.name}
                        onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                        required
                      />
                      <input
                        lang="km"
                        className={uiClasses.inputClass}
                        placeholder="ឈ្មោះ (ភាសាខ្មែរ)"
                        value={catForm.khmer}
                        onChange={(e) => setCatForm({ ...catForm, khmer: e.target.value })}
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Icon (bowl, coffee, tea, sun...)"
                        value={catForm.icon}
                        onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                      />
                      <input
                        type="number"
                        className={uiClasses.inputClass}
                        placeholder="Sort order"
                        value={catForm.sortOrder}
                        onChange={(e) =>
                          setCatForm({ ...catForm, sortOrder: Number(e.target.value) })
                        }
                      />
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          className="size-4 accent-[#d8a740]"
                          checked={catForm.active}
                          onChange={(e) => setCatForm({ ...catForm, active: e.target.checked })}
                        />
                        Active
                      </label>
                      <div className="flex gap-2 sm:col-span-3">
                        <button type="submit" disabled={busy} className={uiClasses.goldButton}>
                          Save Category
                        </button>
                        <button
                          type="button"
                          className={uiClasses.lineButton}
                          onClick={() => setEditingCategoryId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {data.categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/65 bg-white/45 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {cat.name}{' '}
                            {!cat.active && (
                              <span className="text-xs opacity-60">(hidden)</span>
                            )}
                          </p>
                          <p lang="km" className="truncate text-xs opacity-75">
                            {cat.khmer || cat.slug}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                            onClick={() => openCategoryEditor(cat)}
                          >
                            Edit
                          </button>
                          <button
                            className="rounded-lg px-2 py-1 text-xs font-semibold text-[#9a3520] hover:bg-[#f9e3de]/70"
                            onClick={() =>
                              void deleteCategoryApi(cat.id)
                                .then(() => {
                                  flash('Category deleted.');
                                  return loadOverview(true);
                                })
                                .catch((e: unknown) =>
                                  setError(e instanceof Error ? e.message : 'Cannot delete.'),
                                )
                            }
                          >
                            Del
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="glass-surface rounded-[28px] p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-xl font-bold">Menu Dishes &amp; Drinks</h2>
                    <button className={uiClasses.goldButton} onClick={() => openProductEditor(null)}>
                      + Add Dish
                    </button>
                  </div>

                  {editingProductId !== null && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="mb-5 grid gap-3 rounded-2xl border border-[#dfbe72]/60 bg-white/50 p-4 sm:grid-cols-2 lg:grid-cols-3 dark:bg-white/5"
                    >
                      <input
                        className={uiClasses.inputClass}
                        placeholder="slug (e.g. iced-latte)"
                        value={prodForm.slug}
                        onChange={(e) => setProdForm({ ...prodForm, slug: e.target.value })}
                        required
                      />
                      <select
                        className={uiClasses.inputClass}
                        value={prodForm.categoryId}
                        onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                        required
                      >
                        {data.categories.map((cat) => (
                          <option key={cat.id} value={String(cat.id)}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Dish name (English)"
                        value={prodForm.name}
                        onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                        required
                      />
                      <input
                        lang="km"
                        className={uiClasses.inputClass}
                        placeholder="ឈ្មោះមុខម្ហូប (ខ្មែរ)"
                        value={prodForm.khmer}
                        onChange={(e) => setProdForm({ ...prodForm, khmer: e.target.value })}
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Image URL (/canteen/... or https://...)"
                        value={prodForm.imageUrl}
                        onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Badge (Popular, Chef pick...)"
                        value={prodForm.badge}
                        onChange={(e) => setProdForm({ ...prodForm, badge: e.target.value })}
                      />
                      <textarea
                        className={`${uiClasses.inputClass} sm:col-span-2 lg:col-span-3`}
                        rows={2}
                        placeholder="Description (English)"
                        value={prodForm.description}
                        onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                        required
                      />
                      <textarea
                        lang="km"
                        className={`${uiClasses.inputClass} sm:col-span-2 lg:col-span-3`}
                        rows={2}
                        placeholder="ការពិពណ៌នា (ភាសាខ្មែរ)"
                        value={prodForm.descriptionKhmer}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, descriptionKhmer: e.target.value })
                        }
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Guest Price ($)"
                        value={prodForm.priceDollars}
                        onChange={(e) => setProdForm({ ...prodForm, priceDollars: e.target.value })}
                        required
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Student Price ($)"
                        value={prodForm.studentDollars}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, studentDollars: e.target.value })
                        }
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Staff Price ($)"
                        value={prodForm.staffDollars}
                        onChange={(e) => setProdForm({ ...prodForm, staffDollars: e.target.value })}
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Lecturer Price ($)"
                        value={prodForm.lecturerDollars}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, lecturerDollars: e.target.value })
                        }
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Security Price ($)"
                        value={prodForm.securityDollars}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, securityDollars: e.target.value })
                        }
                      />
                      <input
                        type="number"
                        className={uiClasses.inputClass}
                        placeholder="Prep minutes"
                        value={prodForm.minutes}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, minutes: Number(e.target.value) })
                        }
                        required
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Ingredients"
                        value={prodForm.ingredients}
                        onChange={(e) => setProdForm({ ...prodForm, ingredients: e.target.value })}
                      />
                      <input
                        className={uiClasses.inputClass}
                        placeholder="Allergens"
                        value={prodForm.allergens}
                        onChange={(e) => setProdForm({ ...prodForm, allergens: e.target.value })}
                      />
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <input
                            type="checkbox"
                            className="size-4 accent-[#d8a740]"
                            checked={prodForm.featured}
                            onChange={(e) =>
                              setProdForm({ ...prodForm, featured: e.target.checked })
                            }
                          />
                          Featured
                        </label>
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <input
                            type="checkbox"
                            className="size-4 accent-[#d8a740]"
                            checked={prodForm.active}
                            onChange={(e) => setProdForm({ ...prodForm, active: e.target.checked })}
                          />
                          Active
                        </label>
                      </div>
                      <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                        <button type="submit" disabled={busy} className={uiClasses.goldButton}>
                          Save Dish
                        </button>
                        <button
                          type="button"
                          className={uiClasses.lineButton}
                          onClick={() => setEditingProductId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="border-b border-[#e4dac8]/70 text-xs uppercase tracking-wider opacity-75 dark:border-white/12">
                        <tr>
                          <th className="py-2 pr-3">Item</th>
                          <th className="py-2 pr-3">Category</th>
                          <th className="py-2 pr-3">Guest / Student</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e4dac8]/50 dark:divide-white/10">
                        {data.products.map((prod) => {
                          const cat = data.categories.find((c) => c.id === prod.categoryId);
                          return (
                            <tr key={prod.id}>
                              <td className="py-2.5 pr-3">
                                <p className="font-semibold">{prod.name}</p>
                                {prod.khmer && (
                                  <p lang="km" className="text-xs opacity-75">
                                    {prod.khmer}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 pr-3">{cat?.name ?? '—'}</td>
                              <td className="py-2.5 pr-3">
                                {formatMoney(prod.priceCents)} /{' '}
                                {formatMoney(prod.studentCents ?? prod.priceCents)}
                              </td>
                              <td className="py-2.5 pr-3 text-xs">
                                {prod.active ? 'Active' : 'Hidden'}
                                {prod.featured ? ' · Featured' : ''}
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                                  onClick={() => openProductEditor(prod)}
                                >
                                  Edit
                                </button>
                                <button
                                  className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#9a3520] hover:bg-[#f9e3de]/70"
                                  onClick={() =>
                                    void deleteProductApi(prod.id)
                                      .then(() => {
                                        flash('Menu item removed.');
                                        return loadOverview(true);
                                      })
                                      .catch((e: unknown) =>
                                        setError(e instanceof Error ? e.message : 'Cannot delete.'),
                                      )
                                  }
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* ================= CAMPUS LOCATIONS ================= */}
            {tab === 'locations' && (
              <section className="glass-surface rounded-[28px] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dac8]/70 pb-4 dark:border-white/12">
                  <div>
                    <h2 className="font-display text-xl font-bold">Pickup &amp; Delivery Points</h2>
                    <p className="text-xs opacity-75">
                      Control campus handover spots and cash ordering availability.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-white/70 bg-white/55 px-3.5 py-2 text-sm font-semibold dark:border-white/15 dark:bg-white/[0.08]">
                      <input
                        type="checkbox"
                        className="size-4 accent-[#d8a740]"
                        checked={data.cashEnabled ?? true}
                        disabled={busy}
                        onChange={(e) => {
                          const next = e.target.checked;
                          setBusy(true);
                          void updateCashEnabledApi(next)
                            .then(() => {
                              setData((prev) => ({ ...prev, cashEnabled: next }));
                              flash(next ? 'Cash ordering enabled.' : 'Cash ordering paused.');
                            })
                            .catch((err: unknown) =>
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : 'Could not update cash setting.',
                              ),
                            )
                            .finally(() => setBusy(false));
                        }}
                      />
                      Cash at handover enabled
                    </label>
                    <button className={uiClasses.goldButton} onClick={() => openPointEditor(null)}>
                      + Add Location
                    </button>
                  </div>
                </div>

                {editingPointId !== null && (
                  <form
                    onSubmit={handleSavePoint}
                    className="mb-4 grid gap-3 rounded-2xl border border-[#dfbe72]/60 bg-white/50 p-4 sm:grid-cols-3 dark:bg-white/5"
                  >
                    <input
                      className={uiClasses.inputClass}
                      placeholder="slug"
                      value={pointForm.slug}
                      onChange={(e) => setPointForm({ ...pointForm, slug: e.target.value })}
                      required
                    />
                    <input
                      className={uiClasses.inputClass}
                      placeholder="Name (English)"
                      value={pointForm.name}
                      onChange={(e) => setPointForm({ ...pointForm, name: e.target.value })}
                      required
                    />
                    <input
                      lang="km"
                      className={uiClasses.inputClass}
                      placeholder="ឈ្មោះទីតាំង (ខ្មែរ)"
                      value={pointForm.khmer}
                      onChange={(e) => setPointForm({ ...pointForm, khmer: e.target.value })}
                    />
                    <select
                      className={uiClasses.inputClass}
                      value={pointForm.mode}
                      onChange={(e) =>
                        setPointForm({ ...pointForm, mode: e.target.value as FulfillmentMode })
                      }
                    >
                      <option value="pickup">Self Pickup</option>
                      <option value="delivery">Front Desk Delivery</option>
                    </select>
                    <input
                      className={uiClasses.inputClass}
                      placeholder="Fee ($)"
                      value={pointForm.feeDollars}
                      onChange={(e) => setPointForm({ ...pointForm, feeDollars: e.target.value })}
                    />
                    <label className="flex items-center gap-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        className="size-4 accent-[#d8a740]"
                        checked={pointForm.active}
                        onChange={(e) => setPointForm({ ...pointForm, active: e.target.checked })}
                      />
                      Active
                    </label>
                    <div className="flex gap-2 sm:col-span-3">
                      <button type="submit" disabled={busy} className={uiClasses.goldButton}>
                        Save Location
                      </button>
                      <button
                        type="button"
                        className={uiClasses.lineButton}
                        onClick={() => setEditingPointId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  {data.points.map((point) => (
                    <div
                      key={point.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/65 bg-white/45 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div>
                        <p className="font-semibold">
                          {point.name}{' '}
                          {!point.active && <span className="text-xs opacity-60">(hidden)</span>}
                        </p>
                        <p lang="km" className="text-xs opacity-75">
                          {point.khmer || point.slug} · {point.mode} ·{' '}
                          {formatMoney(point.feeCents)}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                          onClick={() => openPointEditor(point)}
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-lg px-2 py-1 text-xs font-semibold text-[#9a3520] hover:bg-[#f9e3de]/70"
                          onClick={() =>
                            void deleteCampusPointApi(point.id)
                              .then(() => {
                                flash('Location updated.');
                                return loadOverview(true);
                              })
                              .catch((e: unknown) =>
                                setError(e instanceof Error ? e.message : 'Cannot delete.'),
                              )
                          }
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ================= ORDERS ================= */}
            {tab === 'orders' && (
              <section className="glass-surface space-y-3 rounded-[28px] p-5">
                <h2 className="font-display text-xl font-bold">Campus Orders</h2>
                {!data.orders.length && (
                  <p className="py-8 text-center text-sm opacity-70">No orders placed yet.</p>
                )}
                {data.orders.map((order) => {
                  const nextStates = NEXT_ORDER_STATUSES[order.status] ?? [];
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-white/65 bg-white/45 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold">
                            {order.reference} ·{' '}
                            <span className="capitalize">{order.status}</span> ·{' '}
                            {formatMoney(order.totalCents)}
                          </p>
                          <p className="text-xs opacity-75">
                            {order.customerName} ({order.customerEmail}) · {order.locationName} (
                            {order.mode})
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {nextStates.map((st) => (
                            <button
                              key={st}
                              disabled={busy}
                              className="rounded-xl border border-[#dfbe72]/80 bg-[#f6e8c2]/85 px-3 py-1.5 text-xs font-bold capitalize text-[#4a3210]"
                              onClick={() => void handleAdvanceOrder(order, st)}
                            >
                              Mark {st}
                            </button>
                          ))}
                        </div>
                      </div>
                      <ul className="mt-2 text-sm">
                        {order.items.map((item, idx) => (
                          <li key={idx}>
                            {item.quantity} × {item.name} ({formatMoney(item.unitCents)})
                          </li>
                        ))}
                      </ul>
                      {order.notes && (
                        <p className="mt-1 text-xs opacity-75">Notes: {order.notes}</p>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* ================= USERS ================= */}
            {tab === 'users' && (
              <section className="glass-surface rounded-[28px] p-5">
                <h2 className="mb-3 font-display text-xl font-bold">
                  Campus Accounts &amp; Role Verification
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-b border-[#e4dac8]/70 text-xs uppercase tracking-wider opacity-75 dark:border-white/12">
                      <tr>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Email</th>
                        <th className="py-2 pr-3">Campus ID</th>
                        <th className="py-2 pr-3">Account Type</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4dac8]/50 dark:divide-white/10">
                      {data.users.map((user) => (
                        <tr key={user.id}>
                          <td className="py-2.5 pr-3 font-semibold">{user.name}</td>
                          <td className="py-2.5 pr-3">{user.email}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs">
                            {user.campusId || '—'}
                          </td>
                          <td className="py-2.5 pr-3">
                            <select
                              className={`${uiClasses.inputClass} !min-h-9 !w-auto !py-1`}
                              value={user.accountType}
                              disabled={busy}
                              onChange={(e) =>
                                void handleUserChange(user.id, {
                                  accountType: e.target.value as AccountType,
                                })
                              }
                            >
                              <option value="guest">Guest</option>
                              <option value="student">Student</option>
                              <option value="lecturer">Lecturer</option>
                              <option value="security">Security</option>
                              <option value="staff">Staff</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              disabled={busy}
                              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                                user.suspended
                                  ? 'bg-[#e6f3ea] text-[#1f5530]'
                                  : 'bg-[#f9e3de] text-[#8c2d19]'
                              }`}
                              onClick={() =>
                                void handleUserChange(user.id, { suspended: !user.suspended })
                              }
                            >
                              {user.suspended ? 'Restore' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
