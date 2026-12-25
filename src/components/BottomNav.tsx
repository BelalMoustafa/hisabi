import { t } from '../i18n';
import type { Lang } from '../types';

export type Tab = 'home' | 'transactions' | 'advisor' | 'settings';

interface Props {
  lang: Lang;
  tab: Tab;
  onTab: (t: Tab) => void;
  onMic: () => void;
}

export function BottomNav({ lang, tab, onTab, onMic }: Props) {
  const items: { id: Tab; label: string }[] = [
    { id: 'home', label: t(lang, 'home') },
    { id: 'transactions', label: t(lang, 'transactions') },
    { id: 'advisor', label: t(lang, 'advisor') },
    { id: 'settings', label: t(lang, 'settings') },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)] dark:border-slate-700 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-lg items-end justify-around px-2 pt-1">
        {items.slice(0, 2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTab(item.id)}
            className={`flex min-w-16 flex-col items-center py-2 text-xs ${
              tab === item.id
                ? 'font-semibold text-teal-700 dark:text-teal-400'
                : 'text-slate-500'
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onMic}
          className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg ring-4 ring-white dark:ring-slate-900"
          aria-label={t(lang, 'mic')}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden>
            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.92V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.08A7 7 0 0 0 17 11z" />
          </svg>
        </button>
        {items.slice(2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTab(item.id)}
            className={`flex min-w-16 flex-col items-center py-2 text-xs ${
              tab === item.id
                ? 'font-semibold text-teal-700 dark:text-teal-400'
                : 'text-slate-500'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}