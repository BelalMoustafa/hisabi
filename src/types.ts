export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

export type AccountType = 'bank' | 'cash' | 'wallet';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  updatedAt: string;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type Category =
  | 'transport'
  | 'food'
  | 'outings'
  | 'bills'
  | 'work'
  | 'health'
  | 'shopping'
  | 'freelance_income'
  | 'other';

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string;
  category: Category;
  isOneOff: boolean;
  note: string;
  createdAt: string;
  /** InstaPay / bank fee deducted from accountId (expense & transfer). */
  fee?: number;
}

export interface SavingsBucket {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  allocationPct: number;
}

export interface AppSettings {
  currency: string;
  currencySymbol: string;
  lang: Lang;
  theme: Theme;
  monthlyBaselineEstimate: number;
  runwayMonthsTarget: number;
  onboardingComplete: boolean;
  googleSheetsUrl: string;
  autoSync: boolean;
  /** Set when the user turns auto-sync off so migration does not re-enable it. */
  syncExplicitlyDisabled?: boolean;
  emergencyFundPct: number;
}

export const DEFAULT_GOOGLE_SHEETS_URL =
  'https://script.google.com/macros/s/AKfycbwP9nZXmO9DQvJi1ijmcbxAhiYqnbMEQY9Xhu0aDJjBSEBwLNKW5QhHdE69x8WCEvc4cQ/exec';

export type SyncStatus = 'synced' | 'syncing' | 'pending';

export interface AppState {
  accounts: Account[];
  transactions: Transaction[];
  savingsBuckets: SavingsBucket[];
  settings: AppSettings;
}

export interface ParsedVoiceTransaction {
  type: TransactionType;
  amount: number | null;
  accountHint: 'bank' | 'cash' | 'wallet' | null;
  category: Category;
  isOneOff: boolean;
  note: string;
  raw: string;
  isInstaPay?: boolean;
  fee?: number;
}

export interface VoiceSheetPreset {
  type?: TransactionType;
  instaPay?: boolean;
  accountType?: 'bank' | 'cash';
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'EGP',
  currencySymbol: 'ج.م',
  lang: 'ar',
  theme: 'dark',
  monthlyBaselineEstimate: 0,
  runwayMonthsTarget: 3,
  onboardingComplete: false,
  googleSheetsUrl: DEFAULT_GOOGLE_SHEETS_URL,
  autoSync: true,
  emergencyFundPct: 20,
};

export const STORAGE_KEY = 'hisabi-state-v1';