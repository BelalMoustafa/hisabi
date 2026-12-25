import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyTransactionToAccounts,
  loadState,
  saveState,
} from '../lib/storage';
import { useBackgroundSync } from '../hooks/useBackgroundSync';
import type {
  Account,
  AppState,
  SavingsBucket,
  SyncStatus,
  Transaction,
  AppSettings,
} from '../types';

interface AppContextValue extends AppState {
  syncStatus: SyncStatus;
  setSettings: (patch: Partial<AppSettings>) => void;
  completeOnboarding: (
    accounts: Account[],
    monthlyBaseline: number
  ) => void;
  addAccount: (account: Omit<Account, 'id' | 'updatedAt'>) => void;
  upsertTransaction: (tx: Transaction, prev?: Transaction) => void;
  removeTransaction: (id: string) => void;
  updateBuckets: (buckets: SavingsBucket[]) => void;
  applyBucketAmounts: (amounts: { id: string; amount: number }[]) => void;
  replaceState: (state: AppState) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());

  const replaceState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const syncStatus = useBackgroundSync({ state, replaceState });

  useEffect(() => {
    saveState(state);
  }, [state]);

  const setSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((s) => ({
      ...s,
      settings: {
        ...s.settings,
        ...patch,
        ...(patch.autoSync === false ? { syncExplicitlyDisabled: true } : {}),
        ...(patch.autoSync === true ? { syncExplicitlyDisabled: false } : {}),
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (accounts: Account[], monthlyBaseline: number) => {
      setState((s) => ({
        ...s,
        accounts,
        settings: {
          ...s.settings,
          monthlyBaselineEstimate: monthlyBaseline,
          onboardingComplete: true,
        },
      }));
    },
    []
  );

  const addAccount = useCallback((account: Omit<Account, 'id' | 'updatedAt'>) => {
    const acc: Account = {
      ...account,
      id: crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, accounts: [...s.accounts, acc] }));
  }, []);

  const upsertTransaction = useCallback((tx: Transaction, prev?: Transaction) => {
    setState((s) => {
      let accounts = s.accounts;
      if (prev) accounts = applyTransactionToAccounts(accounts, prev, true);
      accounts = applyTransactionToAccounts(accounts, tx);
      const exists = s.transactions.some((t) => t.id === tx.id);
      const transactions = exists
        ? s.transactions.map((t) => (t.id === tx.id ? tx : t))
        : [...s.transactions, tx];
      return { ...s, accounts, transactions };
    });
  }, []);

  const removeTransaction = useCallback((id: string) => {
    setState((s) => {
      const tx = s.transactions.find((t) => t.id === id);
      if (!tx) return s;
      const accounts = applyTransactionToAccounts(s.accounts, tx, true);
      return {
        ...s,
        accounts,
        transactions: s.transactions.filter((t) => t.id !== id),
      };
    });
  }, []);

  const updateBuckets = useCallback((buckets: SavingsBucket[]) => {
    setState((s) => ({ ...s, savingsBuckets: buckets }));
  }, []);

  const applyBucketAmounts = useCallback(
    (amounts: { id: string; amount: number }[]) => {
      setState((s) => ({
        ...s,
        savingsBuckets: s.savingsBuckets.map((b) => {
          const add = amounts.find((a) => a.id === b.id);
          return add
            ? { ...b, currentAmount: b.currentAmount + add.amount }
            : b;
        }),
      }));
    },
    []
  );

  const value = useMemo(
    () => ({
      ...state,
      syncStatus,
      setSettings,
      completeOnboarding,
      addAccount,
      upsertTransaction,
      removeTransaction,
      updateBuckets,
      applyBucketAmounts,
      replaceState,
    }),
    [
      state,
      syncStatus,
      setSettings,
      completeOnboarding,
      addAccount,
      upsertTransaction,
      removeTransaction,
      updateBuckets,
      applyBucketAmounts,
      replaceState,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp outside provider');
  return ctx;
}