import { useState } from 'react';
import { t } from '../i18n';
import type { Account, Lang } from '../types';

interface Props {
  lang: Lang;
  currency: string;
  onComplete: (accounts: Account[], monthlyBaseline: number) => void;
}

export function Onboarding({ lang, currency, onComplete }: Props) {
  const [bank, setBank] = useState('0');
  const [cash, setCash] = useState('0');
  const [baseline, setBaseline] = useState('');
  const [wallets, setWallets] = useState<{ name: string; balance: string }[]>([]);

  const addWallet = () => {
    setWallets((w) => [...w, { name: '', balance: '0' }]);
  };

  const submit = () => {
    const now = new Date().toISOString();
    const accounts: Account[] = [
      {
        id: crypto.randomUUID(),
        name: t(lang, 'bank'),
        type: 'bank',
        balance: parseFloat(bank) || 0,
        currency,
        updatedAt: now,
      },
      {
        id: crypto.randomUUID(),
        name: t(lang, 'cash'),
        type: 'cash',
        balance: parseFloat(cash) || 0,
        currency,
        updatedAt: now,
      },
      ...wallets
        .filter((w) => w.name.trim())
        .map((w) => ({
          id: crypto.randomUUID(),
          name: w.name.trim(),
          type: 'wallet' as const,
          balance: parseFloat(w.balance) || 0,
          currency,
          updatedAt: now,
        })),
    ];
    onComplete(accounts, parseFloat(baseline) || 0);
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-teal-800 dark:text-teal-400">
        {t(lang, 'appName')}
      </h1>
      <p className="mb-6 text-slate-600 dark:text-slate-400">
        {t(lang, 'startingBalances')}
      </p>

      <label className="text-sm font-medium">{t(lang, 'bank')}</label>
      <input
        type="number"
        className="mb-3 w-full rounded-xl border p-3 dark:border-slate-600 dark:bg-slate-800"
        value={bank}
        onChange={(e) => setBank(e.target.value)}
      />

      <label className="text-sm font-medium">{t(lang, 'cash')}</label>
      <input
        type="number"
        className="mb-3 w-full rounded-xl border p-3 dark:border-slate-600 dark:bg-slate-800"
        value={cash}
        onChange={(e) => setCash(e.target.value)}
      />

      {wallets.map((w, i) => (
        <div key={i} className="mb-2 flex gap-2">
          <input
            placeholder={lang === 'ar' ? 'اسم المحفظة' : 'Wallet name'}
            className="flex-1 rounded-xl border p-2 dark:border-slate-600 dark:bg-slate-800"
            value={w.name}
            onChange={(e) => {
              const next = [...wallets];
              next[i] = { ...w, name: e.target.value };
              setWallets(next);
            }}
          />
          <input
            type="number"
            className="w-28 rounded-xl border p-2 dark:border-slate-600 dark:bg-slate-800"
            value={w.balance}
            onChange={(e) => {
              const next = [...wallets];
              next[i] = { ...w, balance: e.target.value };
              setWallets(next);
            }}
          />
        </div>
      ))}

      <button
        type="button"
        onClick={addWallet}
        className="mb-4 text-sm font-medium text-teal-700 dark:text-teal-400"
      >
        + {t(lang, 'addWallet')}
      </button>

      <label className="text-sm font-medium">{t(lang, 'monthlyBaseline')}</label>
      <input
        type="number"
        className="mb-6 w-full rounded-xl border p-3 dark:border-slate-600 dark:bg-slate-800"
        value={baseline}
        onChange={(e) => setBaseline(e.target.value)}
      />

      <button
        type="button"
        onClick={submit}
        className="rounded-xl bg-teal-700 py-4 text-lg font-semibold text-white"
      >
        {t(lang, 'startOnboarding')}
      </button>
    </div>
  );
}