import { describe, expect, it } from 'vitest';
import {
  averageMonthlyBaseline,
  calculateIncomeSplit,
  calculateInstaPayFee,
  calculateMonthPacing,
  getBaselineExpensesForMonth,
  getOneOffExpensesForMonth,
  monthUnspentSurplus,
  runwayMonths,
} from './financeEngine';
import { DEFAULT_SETTINGS, type Transaction } from '../types';

const settings = {
  ...DEFAULT_SETTINGS,
  monthlyBaselineEstimate: 8000,
  runwayMonthsTarget: 3,
  emergencyFundPct: 20,
};

function tx(partial: Partial<Transaction> & Pick<Transaction, 'date' | 'type' | 'amount'>): Transaction {
  return {
    id: '1',
    accountId: 'a',
    category: 'other',
    isOneOff: false,
    note: '',
    createdAt: '2025-01-01',
    ...partial,
  };
}

describe('calculateInstaPayFee', () => {
  it.each([
    [0, 0],
    [50, 0.5],
    [100, 0.5],
    [500, 0.5],
    [800, 0.8],
    [1000, 1],
    [2500, 2.5],
    [20000, 20],
    [70000, 20],
  ])('amount %i → fee %s', (amount, fee) => {
    expect(calculateInstaPayFee(amount)).toBe(fee);
  });
});

describe('baseline vs one-off', () => {
  const transactions: Transaction[] = [
    tx({ date: '2025-10-05', type: 'expense', amount: 1000, isOneOff: false }),
    tx({ date: '2025-10-12', type: 'expense', amount: 500, isOneOff: true, category: 'outings' }),
    tx({ date: '2025-11-08', type: 'expense', amount: 2000, isOneOff: false }),
    tx({ date: '2025-11-20', type: 'expense', amount: 100, fee: 0.5, isOneOff: false }),
  ];

  it('sums baseline only per month including fees', () => {
    expect(getBaselineExpensesForMonth(transactions, '2025-10')).toBe(1000);
    expect(getOneOffExpensesForMonth(transactions, '2025-10')).toBe(500);
    expect(getBaselineExpensesForMonth(transactions, '2025-11')).toBe(2100.5);
  });

  it('averages completed months excluding one-offs', () => {
    const avg = averageMonthlyBaseline(
      transactions,
      settings,
      new Date('2025-12-15')
    );
    expect(avg).toBe(1550.25);
  });

  it('falls back to estimate when no history', () => {
    const avg = averageMonthlyBaseline([], settings, new Date('2025-12-15'));
    expect(avg).toBe(8000);
  });
});

describe('runway', () => {
  it('computes months of coverage', () => {
    expect(runwayMonths(24000, 8000)).toBe(3);
    expect(runwayMonths(0, 8000)).toBe(0);
  });
});

describe('income split', () => {
  const transactions: Transaction[] = [
    tx({ date: '2025-12-01', type: 'expense', amount: 3000, isOneOff: false }),
  ];
  const buckets = [{ id: 'goal', name: 'Trip', targetAmount: 10000, currentAmount: 0, allocationPct: 10 }];

  it('allocates allowance runway and savings', () => {
    const split = calculateIncomeSplit(
      20000,
      transactions,
      { ...settings, monthlyBaselineEstimate: 10000 },
      buckets,
      new Date('2025-12-20')
    );
    expect(split.thisMonthAllowance).toBeGreaterThan(0);
    expect(split.runwayReserve).toBeGreaterThan(0);
    expect(split.savingsTotal).toBeGreaterThan(0);
    expect(split.perBucket.some((p) => p.id === '__emergency__')).toBe(true);
    const total =
      split.thisMonthAllowance +
      split.runwayReserve +
      split.savingsTotal +
      split.remainingDiscretionary;
    expect(total).toBeLessThanOrEqual(20000 + 1);
  });
});

describe('month pacing & rollover', () => {
  it('computes mid-month progress and daily allowance', () => {
    const transactions: Transaction[] = [
      tx({ date: '2025-12-05', type: 'expense', amount: 2000, isOneOff: false }),
    ];
    const asOf = new Date('2025-12-15T12:00:00');
    const pacing = calculateMonthPacing(transactions, settings, 20000, asOf);
    expect(pacing.dayOfMonth).toBe(15);
    expect(pacing.totalDaysInMonth).toBe(31);
    expect(pacing.daysLeft).toBe(17);
    expect(pacing.remainingSafeThisMonth).toBeGreaterThan(0);
    expect(pacing.dailySafeBudget).toBeCloseTo(pacing.remainingSafeThisMonth / 17, 5);
  });

  it('uses last day of month (daysLeft = 1)', () => {
    const pacing = calculateMonthPacing([], settings, 5000, new Date('2025-12-31'));
    expect(pacing.daysLeft).toBe(1);
    expect(pacing.dailySafeBudget).toBeCloseTo(pacing.remainingSafeThisMonth, 5);
  });

  it('carries surplus from previous month (including prior-month chain)', () => {
    const transactions: Transaction[] = [
      tx({ date: '2025-11-01', type: 'income', amount: 5000, category: 'freelance_income' }),
      tx({ date: '2025-11-10', type: 'expense', amount: 1000, isOneOff: false }),
    ];
    const asOf = new Date('2025-12-10');
    const novFirst = new Date(2025, 10, 1);
    const decFirst = new Date(2025, 11, 1);
    const carryIntoNov = monthUnspentSurplus(
      transactions,
      settings,
      '2025-10',
      0,
      new Date(novFirst.getFullYear(), novFirst.getMonth(), 0)
    );
    const expectedNovRollover = monthUnspentSurplus(
      transactions,
      settings,
      '2025-11',
      carryIntoNov,
      new Date(decFirst.getFullYear(), decFirst.getMonth(), 0)
    );
    const pacing = calculateMonthPacing(transactions, settings, 15000, asOf);
    expect(pacing.rolledOverFromLastMonth).toBe(expectedNovRollover);
    expect(pacing.rolledOverFromLastMonth).toBeGreaterThan(0);
  });
});