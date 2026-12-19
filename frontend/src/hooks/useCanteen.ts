import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  fetchSession,
  fetchStoreData,
  submitCashOrder,
  toggleFavoriteItem,
  updateCartItem,
  updateProfile,
} from '../services/api';
import { auth, logOut, signInWithGoogle } from '../services/firebase';
import {
  EMPTY_SESSION,
  type FulfillmentMode,
  type SessionState,
  type StoreData,
} from '../types';

export function useCanteen() {
  const [store, setStore] = useState<StoreData>({
    categories: [],
    products: [],
    points: [],
    content: null,
    contentNodes: [],
  });
  const [storeLoading, setStoreLoading] = useState(true);
  const [storeError, setStoreError] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [session, setSession] = useState<SessionState>(EMPTY_SESSION);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadStore = useCallback(async () => {
    setStoreLoading(true);
    setStoreError(false);
    try {
      const data = await fetchStoreData();
      setStore(data);
    } catch {
      setStoreError(true);
    } finally {
      setStoreLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) {
      setSession(EMPTY_SESSION);
      return EMPTY_SESSION;
    }
    const data = await fetchSession();
    setSession(data);
    return data;
  }, []);

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setFirebaseUser(nextUser);
      if (!nextUser) {
        setSession(EMPTY_SESSION);
        return;
      }
      void refreshSession().catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load your account.');
      });
    });
    return unsubscribe;
  }, [refreshSession]);

  const signIn = useCallback(async (): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      await refreshSession();
      return true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to sign in.';
      setError(message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [busy, refreshSession]);

  const signOutUser = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await logOut();
      setSession(EMPTY_SESSION);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const setCartQuantity = useCallback(
    async (productId: number, quantity: number, message?: string) => {
      if (busy) return false;
      setBusy(true);
      setError('');
      setNotice('');
      try {
        const next = await updateCartItem(productId, quantity);
        setSession(next);
        if (message) setNotice(message);
        return true;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not update cart.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  const toggleFavorite = useCallback(
    async (productId: number) => {
      if (busy) return false;
      setBusy(true);
      setError('');
      try {
        const next = await toggleFavoriteItem(productId);
        setSession(next);
        return true;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not update favorites.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  const saveProfile = useCallback(
    async (input: { name?: string; campusId?: string }, message?: string) => {
      if (busy) return false;
      setBusy(true);
      setError('');
      setNotice('');
      try {
        const next = await updateProfile(input);
        setSession(next);
        if (message) setNotice(message);
        return true;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not save profile.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  const checkout = useCallback(
    async (input: {
      mode: FulfillmentMode;
      location: number;
      key: string;
      notes: string;
    }) => {
      if (busy) return false;
      setBusy(true);
      setError('');
      setNotice('');
      try {
        const next = await submitCashOrder({ ...input, payment: 'cash' });
        setSession(next);
        return true;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not place order.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  return {
    store,
    storeLoading,
    storeError,
    firebaseUser,
    session,
    busy,
    error,
    setError,
    notice,
    setNotice,
    loadStore,
    refreshSession,
    signIn,
    signOutUser,
    setCartQuantity,
    toggleFavorite,
    saveProfile,
    checkout,
  };
}
