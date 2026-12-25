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
  emergencyFundPct: number;
}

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
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'EGP',
  currencySymbol: 'ج.م',
  lang: 'ar',
  theme: 'light',
  monthlyBaselineEstimate: 0,
  runwayMonthsTarget: 3,
  onboardingComplete: false,
  googleSheetsUrl: '',
  autoSync: false,
  emergencyFundPct: 20,
};

export const STORAGE_KEY = 'hisabi-state-v1';