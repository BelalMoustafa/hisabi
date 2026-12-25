import {
  advisorTip,
  averageMonthlyBaseline,
  runwayMonths,
  safeToSpendThisMonth,
  totalLiquidBalance,
  getOneOffExpensesForMonth,
} from '../lib/financeEngine';
import { t } from '../i18n';
import type { AppState, Lang } from '../types';

function fmt(n: number, sym: string) {
  return `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${sym}`;
}

export function HomePage({ state, lang }: { state: AppState; lang: Lang }) {
  const sym = state.settings.currencySymbol;
  const liquid = totalLiquidBalance(state.accounts);
  const baseline = averageMonthlyBaseline(state.transactions, state.settings);
  const runway = runwayMonths(liquid, baseline);
  const { safeTotal, dailySafe } = safeToSpendThisMonth(
    state.transactions,
    state.settings,
    liquid
  );
  const month = new Date().toISOString().slice(0, 7);
  const oneOffMonth = getOneOffExpensesForMonth(state.transactions, month);
  const tip = advisorTip(lang, runway, safeTotal, baseline);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-teal-700 p-4 text-white shadow-sm">
        <p className="text-sm opacity-90">{t(lang, 'totalLiquid')}</p>
        <p className="text-3xl font-bold">{fmt(liquid, sym)}</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Kpi title={t(lang, 'safeSpend')} value={fmt(safeTotal, sym)} sub={`${t(lang, 'dailySafe')}: ${fmt(dailySafe, sym)}`} />
        <Kpi
          title={t(lang, 'runway')}
          value={baseline > 0 ? (Number.isFinite(runway) ? runway.toFixed(1) : '∞') : '—'}
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <h3 className="mb-2 text-sm font-semibold text-teal-800 dark:text-teal-400">
          {t(lang, 'advisorTip')}
        </h3>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{tip}</p>
      </section>

      {oneOffMonth > 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t(lang, 'oneOff')} ({month}): {fmt(oneOffMonth, sym)}
        </p>
      )}

      <div className="grid gap-2">
        {state.accounts.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800"
          >
            <span className="font-medium">{a.name}</span>
            <span>{fmt(a.balance, sym)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Kpi({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      <p className="text-xs text-slate-500 dark:text-slate-400">{title}</p>
      <p className="text-lg font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}