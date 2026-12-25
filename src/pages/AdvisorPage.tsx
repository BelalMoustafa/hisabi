import { useState } from 'react';
import { calculateIncomeSplit, calculateMonthPacing, totalLiquidBalance } from '../lib/financeEngine';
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
  const liquid = totalLiquidBalance(state.accounts);
  const pacing = calculateMonthPacing(state.transactions, state.settings, liquid);
  const split =
    amt > 0
      ? calculateIncomeSplit(amt, state.transactions, state.settings, state.savingsBuckets)
      : null;
  const sym = state.settings.currencySymbol;

  const fmt = (n: number) =>
    `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${sym}`;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-700 bg-slate-800/80 p-4">
        <h2 className="mb-3 font-semibold text-teal-400">
          {lang === 'ar' ? 'إيقاع الشهر والترحيل' : 'Month pacing & rollover'}
        </h2>
        <ul className="space-y-2 text-sm text-slate-300">
          <li>
            {lang === 'ar' ? 'اليوم' : 'Day'}:{' '}
            <strong>
              {pacing.dayOfMonth} / {pacing.totalDaysInMonth}
            </strong>{' '}
            · {lang === 'ar' ? 'باقي' : 'left'}: <strong>{pacing.daysLeft}</strong>{' '}
            {lang === 'ar' ? 'أيام' : 'days'}
          </li>
          <li>
            {lang === 'ar' ? 'المتاح اليومي' : 'Daily allowance'}:{' '}
            <strong>{fmt(pacing.dailySafeBudget)}</strong>
          </li>
          <li>
            {lang === 'ar' ? 'مرحل من الشهر الماضي' : 'Carried from last month'}:{' '}
            <strong>{fmt(pacing.rolledOverFromLastMonth)}</strong>
          </li>
          <li>
            {lang === 'ar' ? 'آمن للصرف هذا الشهر' : 'Safe this month'}:{' '}
            <strong>{fmt(pacing.remainingSafeThisMonth)}</strong>
          </li>
          <li>
            {lang === 'ar' ? 'متوقع يترحل للشهر الجاي' : 'Projected next-month rollover'}:{' '}
            <strong>{fmt(pacing.projectedNextMonthRollover)}</strong>
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-700 bg-slate-800/80 p-4">
        <h2 className="mb-2 font-semibold">{t(lang, 'splitSimulator')}</h2>
        <input
          type="number"
          className="mb-3 w-full rounded-xl border border-slate-600 bg-slate-900 p-2"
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
                <li key={p.id} className="pl-2 text-slate-400">
                  {name}: {p.amount.toFixed(0)} {sym}
                </li>
              );
            })}
          </ul>
        )}
        {split && (
          <button
            type="button"
            className="mt-4 w-full rounded-xl bg-teal-600 py-3 text-white"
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
              className="rounded-xl border border-slate-700 bg-slate-800/80 p-3"
            >
              <div className="mb-1 flex justify-between text-sm font-medium">
                <span>{b.name}</span>
                <span>
                  {b.currentAmount.toFixed(0)} / {b.targetAmount.toFixed(0)} {sym}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-700">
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