import { useState } from 'react';
import { calculateIncomeSplit } from '../lib/financeEngine';
import { t } from '../i18n';
import type { AppState, Lang } from '../types';

interface Props {
  state: AppState;
  lang: Lang;
  onApply: (amounts: { id: string; amount: number }[]) => void;
}

export function AdvisorPage({ state, lang, onApply }: Props) {
  const [simAmount, setSimAmount] = useState('10000');
  const amt = parseFloat(simAmount) || 0;
  const split =
    amt > 0
      ? calculateIncomeSplit(amt, state.transactions, state.settings, state.savingsBuckets)
      : null;
  const sym = state.settings.currencySymbol;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="mb-2 font-semibold">{t(lang, 'splitSimulator')}</h2>
        <input
          type="number"
          className="mb-3 w-full rounded-xl border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={simAmount}
          onChange={(e) => setSimAmount(e.target.value)}
        />
        {split && (
          <ul className="space-y-2 text-sm">
            <li>
              {t(lang, 'thisMonthAllowance')}: <strong>{split.thisMonthAllowance.toFixed(0)} {sym}</strong>
            </li>
            <li>
              {t(lang, 'runwayReserve')}: <strong>{split.runwayReserve.toFixed(0)} {sym}</strong>
            </li>
            <li>
              {t(lang, 'savings')}: <strong>{split.savingsTotal.toFixed(0)} {sym}</strong>
            </li>
            {split.perBucket.map((p) => {
              const name =
                p.id === '__emergency__'
                  ? lang === 'ar'
                    ? 'طوارئ'
                    : 'Emergency'
                  : state.savingsBuckets.find((b) => b.id === p.id)?.name ?? p.id;
              return (
                <li key={p.id} className="pl-2 text-slate-600 dark:text-slate-400">
                  {name}: {p.amount.toFixed(0)} {sym}
                </li>
              );
            })}
          </ul>
        )}
        {split && (
          <button
            type="button"
            className="mt-4 w-full rounded-xl bg-teal-700 py-3 text-white"
            onClick={() =>
              onApply(split.perBucket.filter((p) => p.id !== '__emergency__'))
            }
          >
            {t(lang, 'applyAllocation')}
          </button>
        )}
      </section>

      <section className="space-y-3">
        {state.savingsBuckets.map((b) => {
          const pct = b.targetAmount > 0 ? (b.currentAmount / b.targetAmount) * 100 : 0;
          return (
            <div
              key={b.id}
              className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="mb-1 flex justify-between text-sm font-medium">
                <span>{b.name}</span>
                <span>
                  {b.currentAmount.toFixed(0)} / {b.targetAmount.toFixed(0)} {sym}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full bg-teal-600"
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {lang === 'ar' ? 'نسبة التخصيص' : 'Allocation'}: {b.allocationPct}%
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}