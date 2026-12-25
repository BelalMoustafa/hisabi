import { describe, expect, it } from 'vitest';
import {
  averageMonthlyBaseline,
  calculateIncomeSplit,
  getBaselineExpensesForMonth,
  getOneOffExpensesForMonth,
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

describe('baseline vs one-off', () => {
  const transactions: Transaction[] = [
    tx({ date: '2025-10-05', type: 'expense', amount: 1000, isOneOff: false }),
    tx({ date: '2025-10-12', type: 'expense', amount: 500, isOneOff: true, category: 'outings' }),
    tx({ date: '2025-11-08', type: 'expense', amount: 2000, isOneOff: false }),
  ];

  it('sums baseline only per month', () => {
    expect(getBaselineExpensesForMonth(transactions, '2025-10')).toBe(1000);
    expect(getOneOffExpensesForMonth(transactions, '2025-10')).toBe(500);
  });

  it('averages completed months excluding one-offs', () => {
    const avg = averageMonthlyBaseline(
      transactions,
      settings,
      new Date('2025-12-15')
    );
    expect(avg).toBe(1500);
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