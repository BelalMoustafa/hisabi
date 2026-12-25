import { useMemo, useState } from 'react';
import { categoryIcon } from '../lib/categoryIcons';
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
            className="rounded-xl border border-slate-700 bg-slate-800/80 p-3"
          >
            <div className="flex justify-between gap-2">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span>{categoryIcon(tx.category)}</span>
                  <span>{categoryLabel(lang, tx.category)}</span>
                  <span className="rounded-full bg-slate-700 px-2 py-0.5 text-xs">
                    {accName(tx.accountId)}
                  </span>
                  {tx.isOneOff && (
                    <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-xs text-amber-200">
                      {lang === 'ar' ? 'مرة واحدة' : t(lang, 'oneOff')}
                    </span>
                  )}
                  {(tx.fee ?? 0) > 0 && (
                    <span className="rounded-full bg-teal-900/50 px-2 py-0.5 text-xs text-teal-200">
                      {lang === 'ar' ? `عمولة ${tx.fee} ${sym}` : `Fee ${tx.fee} ${sym}`}
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {tx.date} · {t(lang, tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : 'transfer')}
                  {!tx.isOneOff && tx.type === 'expense' && ` · ${t(lang, 'baseline')}`}
                </p>
                {tx.note && <p className="mt-1 truncate text-sm text-slate-400">{tx.note}</p>}
              </div>
              <p
                className={`shrink-0 font-bold ${
                  tx.type === 'income' ? 'text-green-500' : tx.type === 'expense' ? 'text-red-400' : 'text-slate-300'
                }`}
              >
                {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}
                {tx.amount} {sym}
              </p>
            </div>
            <div className="mt-2 flex gap-3 text-sm">
              <button type="button" className="text-teal-400" onClick={() => onEdit(tx)}>
                {t(lang, 'edit')}
              </button>
              <button type="button" className="text-red-400" onClick={() => onDelete(tx.id)}>
                {t(lang, 'delete')}
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}