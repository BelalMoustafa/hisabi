import { useMemo, useState } from 'react';
import { categoryLabel, t } from '../i18n';
import type { AppState, Lang, Transaction, TransactionType } from '../types';

interface Props {
  state: AppState;
  lang: Lang;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export function TransactionsPage({ state, lang, onEdit, onDelete }: Props) {
  const [q, setQ] = useState('');
  const [typeF, setTypeF] = useState<TransactionType | 'all'>('all');
  const [monthF, setMonthF] = useState('');

  const rows = useMemo(() => {
    return [...state.transactions]
      .filter((tx) => {
        if (typeF !== 'all' && tx.type !== typeF) return false;
        if (monthF && !tx.date.startsWith(monthF)) return false;
        if (q && !tx.note.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, q, typeF, monthF]);

  const sym = state.settings.currencySymbol;
  const accName = (id: string) => state.accounts.find((a) => a.id === id)?.name ?? id;

  return (
    <div className="space-y-3">
      <input
        className="w-full rounded-xl border p-3 dark:border-slate-600 dark:bg-slate-800"
        placeholder={t(lang, 'search')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <select
          className="rounded-lg border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800"
          value={typeF}
          onChange={(e) => setTypeF(e.target.value as TransactionType | 'all')}
        >
          <option value="all">{t(lang, 'all')}</option>
          <option value="expense">{t(lang, 'expense')}</option>
          <option value="income">{t(lang, 'income')}</option>
          <option value="transfer">{t(lang, 'transfer')}</option>
        </select>
        <input
          type="month"
          className="rounded-lg border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800"
          value={monthF}
          onChange={(e) => setMonthF(e.target.value)}
        />
      </div>

      {rows.length === 0 ? (
        <p className="text-center text-slate-500">{t(lang, 'noTransactions')}</p>
      ) : (
        rows.map((tx) => (
          <article
            key={tx.id}
            className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex justify-between gap-2">
              <div>
                <p className="font-medium">
                  {categoryLabel(lang, tx.category)} · {t(lang, tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : 'transfer')}
                </p>
                <p className="text-xs text-slate-500">
                  {tx.date} · {accName(tx.accountId)}
                  {tx.isOneOff ? ` · ${t(lang, 'oneOff')}` : ` · ${t(lang, 'baseline')}`}
                </p>
                {tx.note && <p className="mt-1 text-sm">{tx.note}</p>}
              </div>
              <p
                className={`shrink-0 font-bold ${
                  tx.type === 'income' ? 'text-green-600' : tx.type === 'expense' ? 'text-red-600' : 'text-slate-600'
                }`}
              >
                {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}
                {tx.amount} {sym}
              </p>
            </div>
            <div className="mt-2 flex gap-2 text-sm">
              <button type="button" className="text-teal-700" onClick={() => onEdit(tx)}>
                {t(lang, 'edit')}
              </button>
              <button type="button" className="text-red-600" onClick={() => onDelete(tx.id)}>
                {t(lang, 'delete')}
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}