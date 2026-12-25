import { useEffect, useState } from 'react';
import { parseVoiceInput } from '../lib/voiceParser';
import { categoryLabel, t } from '../i18n';
import { useSpeech } from '../hooks/useSpeech';
import type { Account, Category, Lang, Transaction, TransactionType } from '../types';

interface Props {
  open: boolean;
  lang: Lang;
  accounts: Account[];
  initial?: Transaction | null;
  onClose: () => void;
  onConfirm: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
}

const CATEGORIES: Category[] = [
  'transport',
  'food',
  'outings',
  'bills',
  'work',
  'health',
  'shopping',
  'freelance_income',
  'other',
];

export function VoiceSheet({ open, lang, accounts, initial, onClose, onConfirm }: Props) {
  const { listening, supported, start, stop } = useSpeech(lang);
  const [text, setText] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [category, setCategory] = useState<Category>('other');
  const [isOneOff, setIsOneOff] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setType(initial.type);
      setAmount(String(initial.amount));
      setAccountId(initial.accountId);
      setToAccountId(initial.toAccountId ?? '');
      setCategory(initial.category);
      setIsOneOff(initial.isOneOff);
      setNote(initial.note);
      setText(initial.note);
    } else if (accounts[0]) {
      setAccountId(accounts[0].id);
    }
  }, [open, accounts, initial]);

  const applyParse = (raw: string) => {
    const p = parseVoiceInput(raw, lang);
    setType(p.type);
    if (p.amount != null) setAmount(String(p.amount));
    setCategory(p.category);
    setIsOneOff(p.isOneOff);
    setNote(p.note);
    if (p.accountHint) {
      const match = accounts.find((a) =>
        p.accountHint === 'bank'
          ? a.type === 'bank'
          : p.accountHint === 'cash'
            ? a.type === 'cash'
            : a.type === 'wallet'
      );
      if (match) setAccountId(match.id);
    }
  };

  const handleListen = () => {
    if (listening) {
      stop();
      return;
    }
    start((result) => {
      setText(result);
      applyParse(result);
    });
  };

  if (!open) return null;

  const submit = () => {
    const amt = parseFloat(amount);
    if (!accountId || Number.isNaN(amt) || amt <= 0) return;
    onConfirm({
      date: new Date().toISOString().slice(0, 10),
      type,
      amount: amt,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      category,
      isOneOff,
      note: note || text,
    });
    onClose();
    setText('');
    setAmount('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" role="dialog">
      <div className="max-h-[90dvh] w-full overflow-auto rounded-t-2xl bg-white p-4 pb-8 dark:bg-slate-900">
        <h2 className="mb-3 text-lg font-bold">{t(lang, 'review')}</h2>

        {!supported && (
          <input
            className="mb-2 w-full rounded-lg border border-slate-300 p-3 dark:border-slate-600 dark:bg-slate-800"
            placeholder={lang === 'ar' ? 'اكتب المعاملة...' : 'Type transaction...'}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              applyParse(e.target.value);
            }}
          />
        )}

        <button
          type="button"
          onClick={handleListen}
          className={`mb-4 w-full rounded-xl py-3 font-semibold text-white ${
            listening ? 'bg-red-600' : 'bg-teal-700'
          }`}
        >
          {listening ? (lang === 'ar' ? 'وقف' : 'Stop') : t(lang, 'mic')}
        </button>

        <label className="block text-sm font-medium">{t(lang, 'amount')}</label>
        <input
          type="number"
          className="mb-2 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <label className="block text-sm font-medium">{lang === 'ar' ? 'النوع' : 'Type'}</label>
        <select
          className="mb-2 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={type}
          onChange={(e) => setType(e.target.value as TransactionType)}
        >
          <option value="expense">{t(lang, 'expense')}</option>
          <option value="income">{t(lang, 'income')}</option>
          <option value="transfer">{t(lang, 'transfer')}</option>
        </select>

        <label className="block text-sm font-medium">{t(lang, 'account')}</label>
        <select
          className="mb-2 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        {type === 'transfer' && (
          <>
            <label className="block text-sm font-medium">
              {lang === 'ar' ? 'إلى' : 'To'}
            </label>
            <select
              className="mb-2 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </>
        )}

        <label className="block text-sm font-medium">{t(lang, 'category')}</label>
        <select
          className="mb-2 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(lang, c)}
            </option>
          ))}
        </select>

        {type === 'expense' && (
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isOneOff}
              onChange={(e) => setIsOneOff(e.target.checked)}
            />
            {t(lang, 'oneOff')}
          </label>
        )}

        <label className="block text-sm font-medium">{t(lang, 'note')}</label>
        <input
          className="mb-4 w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-300 py-3 dark:border-slate-600"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 rounded-xl bg-teal-700 py-3 font-semibold text-white"
          >
            {t(lang, 'confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}