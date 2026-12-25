import { useEffect, useMemo, useState } from 'react';
import { calculateInstaPayFee } from '../lib/financeEngine';
import { parseVoiceInput } from '../lib/voiceParser';
import { categoryLabel, t } from '../i18n';
import { useSpeech } from '../hooks/useSpeech';
import type {
  Account,
  Category,
  Lang,
  Transaction,
  TransactionType,
  VoiceSheetPreset,
} from '../types';

interface Props {
  open: boolean;
  lang: Lang;
  accounts: Account[];
  initial?: Transaction | null;
  preset?: VoiceSheetPreset | null;
  onClose: () => void;
  onConfirm: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
}

const QUICK_CATEGORIES: Category[] = [
  'transport',
  'food',
  'bills',
  'outings',
  'shopping',
  'other',
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function VoiceSheet({
  open,
  lang,
  accounts,
  initial,
  preset,
  onClose,
  onConfirm,
}: Props) {
  const { listening, supported, start, stop } = useSpeech(lang);
  const [text, setText] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [category, setCategory] = useState<Category>('other');
  const [isOneOff, setIsOneOff] = useState(false);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayIso());
  const [showDate, setShowDate] = useState(false);
  const [instaPayOn, setInstaPayOn] = useState(false);
  const [feeManual, setFeeManual] = useState('');

  const bankAccount = accounts.find((a) => a.type === 'bank');
  const cashAccount = accounts.find((a) => a.type === 'cash');

  const applyPreset = (p: VoiceSheetPreset | null | undefined) => {
    if (!p) return;
    if (p.type) setType(p.type);
    if (p.instaPay) setInstaPayOn(true);
    if (p.accountType) {
      const acc = accounts.find((a) => a.type === p.accountType);
      if (acc) setAccountId(acc.id);
    } else if (p.instaPay && bankAccount) {
      setAccountId(bankAccount.id);
    }
  };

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
      setDate(initial.date);
      const hasFee = (initial.fee ?? 0) > 0;
      setInstaPayOn(hasFee);
      setFeeManual(hasFee ? String(initial.fee) : '');
    } else {
      setText('');
      setAmount('');
      setNote('');
      setIsOneOff(false);
      setDate(todayIso());
      setShowDate(false);
      setInstaPayOn(false);
      setFeeManual('');
      setType('expense');
      if (accounts[0]) setAccountId(accounts[0].id);
      applyPreset(preset);
    }
  }, [open, accounts, initial, preset]);

  const applyParse = (raw: string) => {
    const p = parseVoiceInput(raw, lang);
    setType(p.type);
    if (p.amount != null) setAmount(String(p.amount));
    setCategory(p.category);
    setIsOneOff(p.isOneOff);
    setNote(p.note);
    if (p.isInstaPay) {
      setInstaPayOn(true);
      if (p.fee != null) setFeeManual(String(p.fee));
    }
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

  const amtNum = parseFloat(amount) || 0;
  const autoFee = instaPayOn && type !== 'income' ? calculateInstaPayFee(amtNum) : 0;
  const feeNum = instaPayOn
    ? feeManual !== ''
      ? parseFloat(feeManual) || 0
      : autoFee
    : 0;

  const totalDebit = useMemo(() => {
    if (type === 'income') return 0;
    return amtNum + feeNum;
  }, [type, amtNum, feeNum]);

  if (!open) return null;

  const submit = () => {
    if (!accountId || Number.isNaN(amtNum) || amtNum <= 0) return;
    if (type === 'transfer' && !toAccountId) return;
    onConfirm({
      date,
      type,
      amount: amtNum,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      category,
      isOneOff,
      note: note || text,
      fee: feeNum > 0 ? feeNum : undefined,
    });
    onClose();
  };

  const sym = lang === 'ar' ? 'ج.م' : 'EGP';

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50" role="dialog">
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-slate-900 text-white shadow-2xl">
        <div className="shrink-0 border-b border-slate-700 p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleListen}
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                listening ? 'bg-red-600' : 'bg-teal-600'
              }`}
              aria-label={t(lang, 'mic')}
            >
              🎙️
            </button>
            <input
              className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm"
              placeholder={
                lang === 'ar'
                  ? 'اكتب أو اتكلم... مثال: حولت 500 من انستا'
                  : 'Type or speak... e.g. sent 500 via InstaPay'
              }
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                applyParse(e.target.value);
              }}
            />
          </div>
          {!supported && (
            <p className="mt-2 text-xs text-slate-400">
              {lang === 'ar' ? 'اكتب المعاملة في الحقل أعلاه' : 'Type your transaction above'}
            </p>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
          <div>
            <p className="mb-1 text-xs text-slate-400">{lang === 'ar' ? 'النوع' : 'Type'}</p>
            <div className="flex flex-wrap gap-2">
              {(['expense', 'income', 'transfer'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setType(tp)}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${
                    type === tp ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {t(lang, tp)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-slate-400">{t(lang, 'amount')}</p>
            <input
              type="number"
              inputMode="decimal"
              className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-3 text-lg font-semibold"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div>
            <p className="mb-1 text-xs text-slate-400">{t(lang, 'account')}</p>
            <div className="flex flex-wrap gap-2">
              {bankAccount && (
                <button
                  type="button"
                  onClick={() => setAccountId(bankAccount.id)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    accountId === bankAccount.id ? 'bg-teal-600' : 'bg-slate-800'
                  }`}
                >
                  {t(lang, 'bank')}
                </button>
              )}
              {cashAccount && (
                <button
                  type="button"
                  onClick={() => setAccountId(cashAccount.id)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    accountId === cashAccount.id ? 'bg-teal-600' : 'bg-slate-800'
                  }`}
                >
                  {t(lang, 'cash')}
                </button>
              )}
            </div>
          </div>

          {type === 'transfer' && (
            <div>
              <p className="mb-1 text-xs text-slate-400">{lang === 'ar' ? 'إلى' : 'To'}</p>
              <div className="flex flex-wrap gap-2">
                {accounts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setToAccountId(a.id)}
                    className={`rounded-full px-3 py-1.5 text-sm ${
                      toAccountId === a.id ? 'bg-teal-600' : 'bg-slate-800'
                    }`}
                  >
                    {a.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type !== 'income' && (
            <div>
              <p className="mb-1 text-xs text-slate-400">{t(lang, 'category')}</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`rounded-full px-3 py-1.5 text-sm ${
                      category === c ? 'bg-teal-600' : 'bg-slate-800'
                    }`}
                  >
                    {categoryLabel(lang, c)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type !== 'income' && (
            <InstaPayFeeRow
              lang={lang}
              sym={sym}
              on={instaPayOn}
              fee={feeNum}
              feeManual={feeManual}
              onToggle={() => {
                setInstaPayOn((v) => {
                  const next = !v;
                  if (next && feeManual === '') setFeeManual(String(calculateInstaPayFee(amtNum)));
                  return next;
                });
              }}
              onFeeChange={setFeeManual}
            />
          )}

          {totalDebit > 0 && feeNum > 0 && (
            <p className="text-sm text-teal-300">
              {lang === 'ar'
                ? `إجمالي الخصم من البنك: ${totalDebit.toLocaleString()} ${sym}`
                : `Total debited: ${totalDebit.toLocaleString()} ${sym}`}
            </p>
          )}

          {type === 'expense' && (
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={isOneOff}
                onChange={(e) => setIsOneOff(e.target.checked)}
                className="rounded"
              />
              {t(lang, 'oneOff')}
            </label>
          )}

          <button
            type="button"
            onClick={() => setShowDate((s) => !s)}
            className="text-xs text-slate-400 underline"
          >
            {lang === 'ar' ? 'اليوم' : 'Today'} — {date}
            {showDate ? ' ▲' : ' ▼'}
          </button>
          {showDate && (
            <input
              type="date"
              className="w-full rounded-lg border border-slate-600 bg-slate-800 p-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}
        </div>

        <div className="shrink-0 border-t border-slate-700 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={submit}
            className="w-full rounded-2xl bg-teal-600 py-4 text-lg font-bold text-white"
          >
            {t(lang, 'save')}
          </button>
        </div>
      </div>
    </div>
  );
}

function InstaPayFeeRow({
  lang,
  sym,
  on,
  fee,
  feeManual,
  onToggle,
  onFeeChange,
}: {
  lang: Lang;
  sym: string;
  on: boolean;
  fee: number;
  feeManual: string;
  onToggle: () => void;
  onFeeChange: (v: string) => void;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${on ? 'border-teal-500 bg-teal-950/40' : 'border-slate-700 bg-slate-800/50'}`}
    >
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between text-sm">
        <span>⚡ {lang === 'ar' ? 'عمولة إنستاباي' : 'InstaPay fee'}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${on ? 'bg-teal-600' : 'bg-slate-600'}`}>
          {on ? (lang === 'ar' ? 'مفعّل' : 'On') : lang === 'ar' ? 'إيقاف' : 'Off'}
        </span>
      </button>
      {on && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            className="w-24 rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 text-sm"
            value={feeManual}
            onChange={(e) => onFeeChange(e.target.value)}
          />
          <span className="text-xs text-slate-400">
            {lang === 'ar' ? `≈ ${fee} ${sym}` : `≈ ${fee} ${sym}`}
          </span>
        </div>
      )}
    </div>
  );
}