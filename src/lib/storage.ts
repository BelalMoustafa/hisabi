import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  type Account,
  type AppState,
  type SavingsBucket,
  type Transaction,
} from '../types';
import { migrateSheetSettings } from './syncPolicy';

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as AppState;
    return {
      ...emptyState(),
      ...parsed,
      settings: migrateSheetSettings(parsed.settings ?? {}),
    };
  } catch {
    return emptyState();
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function emptyState(): AppState {
  return {
    accounts: [],
    transactions: [],
    savingsBuckets: defaultBuckets(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

function defaultBuckets(): SavingsBucket[] {
  return [
    {
      id: 'emergency',
      name: 'Emergency',
      targetAmount: 50000,
      currentAmount: 0,
      allocationPct: 0,
    },
  ];
}

export function applyTransactionToAccounts(
  accounts: Account[],
  tx: Transaction,
  reverse = false
): Account[] {
  const mult = reverse ? -1 : 1;
  const next = accounts.map((a) => ({ ...a }));

  const touch = (id: string, delta: number) => {
    const acc = next.find((a) => a.id === id);
    if (acc) {
      acc.balance += delta;
      acc.updatedAt = new Date().toISOString();
    }
  };

  const fee = tx.fee ?? 0;

  if (tx.type === 'income') {
    touch(tx.accountId, mult * tx.amount);
  } else if (tx.type === 'expense') {
    touch(tx.accountId, mult * -(tx.amount + fee));
  } else if (tx.type === 'transfer') {
    touch(tx.accountId, mult * -(tx.amount + fee));
    if (tx.toAccountId) {
      touch(tx.toAccountId, mult * tx.amount);
    }
  }

  return next;
}

export function exportTransactionsCsv(transactions: Transaction[]): string {
  const header =
    'id,date,type,amount,accountId,toAccountId,category,isOneOff,note,createdAt,fee';
  const rows = transactions.map((t) =>
    [
      t.id,
      t.date,
      t.type,
      t.amount,
      t.accountId,
      t.toAccountId ?? '',
      t.category,
      t.isOneOff,
      `"${t.note.replace(/"/g, '""')}"`,
      t.createdAt,
      t.fee ?? 0,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}