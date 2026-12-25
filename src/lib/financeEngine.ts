import type { AppSettings, SavingsBucket, Transaction } from '../types';

function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function getBaselineExpensesForMonth(
  transactions: Transaction[],
  month: string
): number {
  return transactions
    .filter(
      (t) =>
        t.type === 'expense' &&
        !t.isOneOff &&
        monthKey(t.date) === month
    )
    .reduce((s, t) => s + t.amount, 0);
}

export function getOneOffExpensesForMonth(
  transactions: Transaction[],
  month: string
): number {
  return transactions
    .filter(
      (t) =>
        t.type === 'expense' &&
        t.isOneOff &&
        monthKey(t.date) === month
    )
    .reduce((s, t) => s + t.amount, 0);
}

export function averageMonthlyBaseline(
  transactions: Transaction[],
  settings: AppSettings,
  asOf: Date = new Date()
): number {
  const months = new Set<string>();
  for (const t of transactions) {
    if (t.type === 'expense' && !t.isOneOff) {
      months.add(monthKey(t.date));
    }
  }

  const currentMonth = monthKey(asOf.toISOString().slice(0, 10));
  const completeMonths: number[] = [];

  for (const m of months) {
    if (m === currentMonth) continue;
    const d = new Date(`${m}-01`);
    const now = asOf;
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
      continue;
    }
    const total = getBaselineExpensesForMonth(transactions, m);
    if (total > 0) completeMonths.push(total);
  }

  if (completeMonths.length === 0) {
    return settings.monthlyBaselineEstimate;
  }

  return completeMonths.reduce((a, b) => a + b, 0) / completeMonths.length;
}

export function totalLiquidBalance(accountBalances: { balance: number }[]): number {
  return accountBalances.reduce((s, a) => s + a.balance, 0);
}

export function runwayMonths(
  liquidTotal: number,
  monthlyBaseline: number
): number {
  if (monthlyBaseline <= 0) return liquidTotal > 0 ? Infinity : 0;
  return liquidTotal / monthlyBaseline;
}

export interface IncomeSplitRecommendation {
  thisMonthAllowance: number;
  runwayReserve: number;
  savingsTotal: number;
  perBucket: { id: string; amount: number }[];
  remainingDiscretionary: number;
}

export function calculateIncomeSplit(
  incomeAmount: number,
  transactions: Transaction[],
  settings: AppSettings,
  buckets: SavingsBucket[],
  asOf: Date = new Date()
): IncomeSplitRecommendation {
  const month = monthKey(asOf.toISOString().slice(0, 10));
  const monthlyBaseline = averageMonthlyBaseline(transactions, settings, asOf);
  const spentBaselineThisMonth = getBaselineExpensesForMonth(transactions, month);
  const remainingMonthNeed = Math.max(0, monthlyBaseline - spentBaselineThisMonth);

  const thisMonthAllowance = Math.min(incomeAmount, remainingMonthNeed);

  const runwayReserve =
    monthlyBaseline > 0
      ? Math.min(
          incomeAmount - thisMonthAllowance,
          monthlyBaseline * settings.runwayMonthsTarget * 0.15
        )
      : 0;

  const emergencyPct = settings.emergencyFundPct / 100;
  const emergencyBucketAmt = incomeAmount * emergencyPct;
  const perBucket = buckets.map((b) => ({
    id: b.id,
    amount: incomeAmount * (b.allocationPct / 100),
  }));
  const customSavings = perBucket.reduce((s, p) => s + p.amount, 0);
  const savingsTotal = emergencyBucketAmt + customSavings;

  let remainder = incomeAmount - thisMonthAllowance - runwayReserve - savingsTotal;
  const runwayTopUp = remainder > 0 ? Math.min(remainder, monthlyBaseline * 0.1) : 0;
  remainder -= runwayTopUp;

  return {
    thisMonthAllowance,
    runwayReserve: runwayReserve + runwayTopUp,
    savingsTotal,
    perBucket: [{ id: '__emergency__', amount: emergencyBucketAmt }, ...perBucket],
    remainingDiscretionary: Math.max(0, remainder),
  };
}

export function safeToSpendThisMonth(
  transactions: Transaction[],
  settings: AppSettings,
  liquidTotal: number,
  asOf: Date = new Date()
): { safeTotal: number; dailySafe: number } {
  const month = monthKey(asOf.toISOString().slice(0, 10));
  const baseline = averageMonthlyBaseline(transactions, settings, asOf);
  const spent = getBaselineExpensesForMonth(transactions, month);
  const remainingBudget = Math.max(0, baseline - spent);

  const runwayNeed = baseline * settings.runwayMonthsTarget;
  const lockedForRunway = Math.max(0, runwayNeed - (liquidTotal - remainingBudget));
  const safeTotal = Math.max(0, Math.min(remainingBudget, liquidTotal - lockedForRunway * 0.5));

  const day = asOf.getDate();
  const daysInMonth = new Date(asOf.getFullYear(), asOf.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - day + 1);
  const dailySafe = safeTotal / daysLeft;

  return { safeTotal, dailySafe };
}

export function advisorTip(
  lang: 'ar' | 'en',
  runway: number,
  safeTotal: number,
  baseline: number
): string {
  if (lang === 'ar') {
    if (runway < 1 && baseline > 0) {
      return 'رصيدك الحالي يغطي أقل من شهر — ركّز على تقليل المصروف الأساسي أو زيادة الدخل هذا الشهر.';
    }
    if (safeTotal <= 0) {
      return 'ميزانية الشهر الأساسية خلصت — أي صرف جديد يكون استثنائي، مايتحسبش في خطتك الجاية.';
    }
    if (runway >= 3) {
      return 'ممتاز! عندك مدخرات تكفي أكتر من ٣ شهور — في مجال تزود الاستثمار في أهدافك.';
    }
    return `المتاح الآمن للصرف: ${Math.round(safeTotal)} — وزّعها على باقي أيام الشهر.`;
  }
  if (runway < 1 && baseline > 0) {
    return 'Liquid balance covers less than one month — trim baseline spending or book income soon.';
  }
  if (safeTotal <= 0) {
    return 'Monthly baseline budget is used up — treat new spending as one-off only.';
  }
  if (runway >= 3) {
    return 'Great runway (3+ months) — consider increasing savings goal contributions.';
  }
  return `Safe to spend this month: ${Math.round(safeTotal)} — spread it across remaining days.`;
}