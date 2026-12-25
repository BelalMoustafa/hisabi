import {
  advisorTip,
  averageMonthlyBaseline,
  calculateMonthPacing,
  runwayMonths,
  totalLiquidBalance,
  getOneOffExpensesForMonth,
} from '../lib/financeEngine';
import { t } from '../i18n';
import type { AppState, Lang, VoiceSheetPreset } from '../types';

function fmt(n: number, sym: string) {
  return `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${sym}`;
}

interface Props {
  state: AppState;
  lang: Lang;
  onQuickAction: (preset?: VoiceSheetPreset) => void;
}

export function HomePage({ state, lang, onQuickAction }: Props) {
  const sym = state.settings.currencySymbol;
  const liquid = totalLiquidBalance(state.accounts);
  const baseline = averageMonthlyBaseline(state.transactions, state.settings);
  const runway = runwayMonths(liquid, baseline);
  const pacing = calculateMonthPacing(state.transactions, state.settings, liquid);
  const month = new Date().toISOString().slice(0, 7);
  const oneOffMonth = getOneOffExpensesForMonth(state.transactions, month);
  const tip = advisorTip(lang, runway, pacing.remainingSafeThisMonth, baseline);

  const bank = state.accounts.find((a) => a.type === 'bank');
  const cash = state.accounts.find((a) => a.type === 'cash');

  const dayLine =
    lang === 'ar'
      ? `اليوم ${pacing.dayOfMonth} من ${pacing.totalDaysInMonth} • باقي ${pacing.daysLeft} أيام`
      : `Day ${pacing.dayOfMonth} of ${pacing.totalDaysInMonth} • ${pacing.daysLeft} days left`;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-gradient-to-br from-teal-800 to-slate-900 p-4 text-white shadow-lg ring-1 ring-teal-500/30">
        <p className="text-sm opacity-90">{t(lang, 'totalLiquid')}</p>
        <p className="text-3xl font-bold tracking-tight">{fmt(liquid, sym)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {bank && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs backdrop-blur">
              {t(lang, 'bank')}: {fmt(bank.balance, sym)}
            </span>
          )}
          {cash && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs backdrop-blur">
              {t(lang, 'cash')}: {fmt(cash.balance, sym)}
            </span>
          )}
        </div>
        <div className="mt-4 border-t border-white/20 pt-3">
          <p className="text-xs opacity-80">{t(lang, 'safeSpend')}</p>
          <p className="text-2xl font-semibold">{fmt(pacing.remainingSafeThisMonth, sym)}</p>
          <p className="mt-1 text-xs opacity-90">{dayLine}</p>
          <p className="mt-1 text-sm text-teal-200">
            {lang === 'ar'
              ? `المتاح يوميًا: ${fmt(pacing.dailySafeBudget, sym)}`
              : `Daily: ${fmt(pacing.dailySafeBudget, sym)}`}
          </p>
          <p className="text-xs text-teal-100/80">
            {lang === 'ar'
              ? `مرحل للشهر الجاي: ${fmt(pacing.projectedNextMonthRollover, sym)}`
              : `Rolling to next month: ${fmt(pacing.projectedNextMonthRollover, sym)}`}
          </p>
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <QuickBtn emoji="🎙️" label={t(lang, 'mic')} onClick={() => onQuickAction()} />
        <QuickBtn
          emoji="+"
          label={t(lang, 'expense')}
          onClick={() => onQuickAction({ type: 'expense' })}
        />
        <QuickBtn
          emoji="+"
          label={t(lang, 'income')}
          onClick={() => onQuickAction({ type: 'income' })}
        />
        <QuickBtn
          emoji="⚡"
          label={lang === 'ar' ? 'إنستاباي' : 'InstaPay'}
          onClick={() =>
            onQuickAction({ type: 'expense', instaPay: true, accountType: 'bank' })
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Kpi title={t(lang, 'dailySafe')} value={fmt(pacing.dailySafeBudget, sym)} />
        <Kpi
          title={t(lang, 'runway')}
          value={baseline > 0 ? (Number.isFinite(runway) ? runway.toFixed(1) : '∞') : '—'}
        />
      </div>

      <section className="rounded-2xl border border-slate-700 bg-slate-800/80 p-4">
        <h3 className="mb-2 text-sm font-semibold text-teal-400">{t(lang, 'advisorTip')}</h3>
        <p className="text-sm leading-relaxed text-slate-300">{tip}</p>
      </section>

      {oneOffMonth > 0 && (
        <p className="text-sm text-slate-500">
          {t(lang, 'oneOff')} ({month}): {fmt(oneOffMonth, sym)}
        </p>
      )}
    </div>
  );
}

function QuickBtn({
  emoji,
  label,
  onClick,
}: {
  emoji: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 flex-col items-center rounded-2xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-medium text-slate-200"
    >
      <span className="mb-1 text-lg">{emoji}</span>
      {label}
    </button>
  );
}

function Kpi({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/80 p-3">
      <p className="text-xs text-slate-400">{title}</p>
      <p className="text-lg font-bold text-slate-100">{value}</p>
    </div>
  );
}