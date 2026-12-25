import type { Category, ParsedVoiceTransaction, TransactionType } from '../types';
import { calculateInstaPayFee } from './financeEngine';
import { extractAmount, normalizeDigits } from './numbers';

const INCOME_AR = /جالي|قبضت|دخل|تحويل\s*ليا|استلمت|وصلني/;
const INCOME_EN = /received|income|paid\s*me|got\s*paid|salary|invoice\s*paid/i;
const EXPENSE_AR = /صرفت|دفعت|اشتريت|خروجة|خروجه|مواصلات|مصروف/;
const EXPENSE_EN = /spent|paid|bought|expense|cost/i;
const TRANSFER_AR = /سحبت|حولت|نقلت/;
const TRANSFER_EN = /transfer|moved|withdrew/i;

const INSTAPAY = /انستا\s*باي|انستاباي|انستا|instapay/i;
const BANK = /بنك|فيزا|visa|bank|card/i;
const CASH = /كاش|للكاش|في\s*ايدي|في\s*إيدي|cash|wallet\s*cash/i;

const RECHARGE_BILLS =
  /شحنت|شحن|رصيد|باقة|فودافون|اورنج|اتصالات|وي|فوري|سددت|فاتورة|recharge|top\s*up/i;

const ONE_OFF =
  /خروجة|خروجه|فسحة|هدية|سفر|مفاجئ|outing|one-off|one\s*off|gift|trip|surprise/i;

const CATEGORY_RULES: { pattern: RegExp; category: Category }[] = [
  { pattern: /مواصلات|اوبر|أوبر|uber|مترو|ميكروباص|بنزين|transport|metro|gas/i, category: 'transport' },
  { pattern: /أكل|اكل|غدا|فطار|قهوة|سوبر\s*ماركت|food|lunch|breakfast|coffee|grocery/i, category: 'food' },
  { pattern: /خروجة|خروجه|سينما|فسحة|outing|cinema/i, category: 'outings' },
  { pattern: /نت|كهرباء|باقة|إيجار|ايجار|اشتراك|bills|rent|electric|internet|subscription/i, category: 'bills' },
  { pattern: /شغل|دومين|هوست|work|domain|hosting|freelance/i, category: 'work' },
  { pattern: /دكتور|صيدلية|health|doctor|pharmacy|medical/i, category: 'health' },
  { pattern: /لبس|مشتريات|shopping|clothes/i, category: 'shopping' },
  { pattern: /فريلانس|freelance|client|مشروع/i, category: 'freelance_income' },
];

function isInstaPayMention(text: string): boolean {
  return INSTAPAY.test(normalizeDigits(text));
}

function isRechargeOrBill(text: string): boolean {
  return RECHARGE_BILLS.test(normalizeDigits(text));
}

function detectType(text: string): TransactionType {
  const t = normalizeDigits(text);
  if (INCOME_AR.test(t) || INCOME_EN.test(t)) return 'income';
  if (isRechargeOrBill(t)) return 'expense';
  if (TRANSFER_AR.test(t) || TRANSFER_EN.test(t)) {
    if (!EXPENSE_AR.test(t) && !EXPENSE_EN.test(t)) return 'transfer';
  }
  if (EXPENSE_AR.test(t) || EXPENSE_EN.test(t)) return 'expense';
  return 'expense';
}

function detectAccount(text: string): 'bank' | 'cash' | 'wallet' | null {
  const t = normalizeDigits(text);
  if (isInstaPayMention(t) || BANK.test(t)) return 'bank';
  if (CASH.test(t)) return 'cash';
  return null;
}

function detectCategory(text: string, type: TransactionType): Category {
  const t = normalizeDigits(text);
  if (isRechargeOrBill(t)) return 'bills';
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(t)) return rule.category;
  }
  if (type === 'income') return 'freelance_income';
  return 'other';
}

function detectOneOff(text: string, category: Category): boolean {
  if (category === 'outings') return true;
  return ONE_OFF.test(normalizeDigits(text));
}

export function parseVoiceInput(raw: string, _lang: 'ar' | 'en' = 'ar'): ParsedVoiceTransaction {
  const text = raw.trim();
  const type = detectType(text);
  const amount = extractAmount(text);
  const accountHint = detectAccount(text);
  const category = detectCategory(text, type);
  const isOneOff = type === 'expense' && detectOneOff(text, category);
  const instapay = isInstaPayMention(text);
  const isInstaPay = instapay && type !== 'income';
  const fee =
    isInstaPay && amount != null && amount > 0 ? calculateInstaPayFee(amount) : undefined;

  return {
    type,
    amount,
    accountHint,
    category,
    isOneOff,
    note: text,
    raw: text,
    isInstaPay: isInstaPay || undefined,
    fee,
  };
}