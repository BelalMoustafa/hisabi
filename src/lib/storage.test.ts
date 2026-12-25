import { describe, expect, it } from 'vitest';
import { applyTransactionToAccounts } from './storage';
import type { Account, Transaction } from '../types';

const accounts: Account[] = [
  {
    id: 'bank',
    name: 'Bank',
    type: 'bank',
    balance: 10000,
    currency: 'EGP',
    updatedAt: '2025-01-01',
  },
  {
    id: 'cash',
    name: 'Cash',
    type: 'cash',
    balance: 1000,
    currency: 'EGP',
    updatedAt: '2025-01-01',
  },
];

function mkTx(partial: Partial<Transaction> & Pick<Transaction, 'type' | 'amount'>): Transaction {
  return {
    id: 't1',
    date: '2025-12-01',
    accountId: 'bank',
    category: 'other',
    isOneOff: false,
    note: '',
    createdAt: '2025-12-01',
    ...partial,
  };
}

describe('applyTransactionToAccounts with fee', () => {
  it('deducts amount + fee on expense', () => {
    const tx = mkTx({ type: 'expense', amount: 500, fee: 0.5 });
    const next = applyTransactionToAccounts(accounts, tx);
    expect(next.find((a) => a.id === 'bank')!.balance).toBe(9499.5);
  });

  it('deducts fee on transfer and credits destination without fee', () => {
    const tx = mkTx({
      type: 'transfer',
      amount: 500,
      fee: 0.5,
      toAccountId: 'cash',
    });
    const next = applyTransactionToAccounts(accounts, tx);
    expect(next.find((a) => a.id === 'bank')!.balance).toBe(9499.5);
    expect(next.find((a) => a.id === 'cash')!.balance).toBe(1500);
  });

  it('reverses expense with fee on delete', () => {
    const tx = mkTx({ type: 'expense', amount: 200, fee: 0.5 });
    const applied = applyTransactionToAccounts(accounts, tx);
    const reversed = applyTransactionToAccounts(applied, tx, true);
    expect(reversed.find((a) => a.id === 'bank')!.balance).toBe(10000);
  });

  it('income ignores fee', () => {
    const tx = mkTx({ type: 'income', amount: 1000, fee: 5 });
    const next = applyTransactionToAccounts(accounts, tx);
    expect(next.find((a) => a.id === 'bank')!.balance).toBe(11000);
  });
});