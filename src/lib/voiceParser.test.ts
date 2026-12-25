import { describe, expect, it } from 'vitest';
import { parseVoiceInput } from './voiceParser';

describe('parseVoiceInput Arabic', () => {
  it('parses expense with Egyptian Arabic and amount', () => {
    const p = parseVoiceInput('صرفت ٣٠٠ جينه مواصلات اوبر من الكاش', 'ar');
    expect(p.type).toBe('expense');
    expect(p.amount).toBe(300);
    expect(p.category).toBe('transport');
    expect(p.accountHint).toBe('cash');
  });

  it('parses income phrases', () => {
    const p = parseVoiceInput('جالي ١٥ الف على البنك من فريلانس', 'ar');
    expect(p.type).toBe('income');
    expect(p.amount).toBe(15000);
    expect(p.accountHint).toBe('bank');
    expect(p.category).toBe('freelance_income');
  });

  it('detects transfer', () => {
    const p = parseVoiceInput('حولت 500 من البنك للكاش', 'ar');
    expect(p.type).toBe('transfer');
    expect(p.amount).toBe(500);
  });

  it('flags outings as one-off', () => {
    const p = parseVoiceInput('صرفت 200 خروجة سينما', 'ar');
    expect(p.isOneOff).toBe(true);
    expect(p.category).toBe('outings');
  });

  it('parses spoken thousands', () => {
    const p = parseVoiceInput('دفعت نص الف جنيه نت', 'ar');
    expect(p.amount).toBe(500);
    expect(p.category).toBe('bills');
  });

  it('parses alf with number', () => {
    const p = parseVoiceInput('اشتريت لبس ب 2 الف', 'ar');
    expect(p.amount).toBe(2000);
    expect(p.category).toBe('shopping');
  });
});

describe('parseVoiceInput English', () => {
  it('parses spent with k suffix', () => {
    const p = parseVoiceInput('spent 2.5k on food from cash', 'en');
    expect(p.type).toBe('expense');
    expect(p.amount).toBe(2500);
    expect(p.category).toBe('food');
    expect(p.accountHint).toBe('cash');
  });

  it('parses income paid me', () => {
    const p = parseVoiceInput('received 1500 paid me on bank freelance', 'en');
    expect(p.type).toBe('income');
    expect(p.amount).toBe(1500);
  });

  it('marks surprise outing one-off', () => {
    const p = parseVoiceInput('paid 400 outing gift surprise', 'en');
    expect(p.isOneOff).toBe(true);
  });
});