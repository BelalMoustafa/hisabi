import { t } from '../i18n';
import type { Lang, SyncStatus } from '../types';

const styles: Record<SyncStatus, string> = {
  synced: 'text-teal-600 dark:text-teal-400',
  syncing: 'text-amber-600 dark:text-amber-400',
  pending: 'text-slate-500 dark:text-slate-400',
};

export function SyncIndicator({ lang, status }: { lang: Lang; status: SyncStatus }) {
  const label =
    status === 'syncing'
      ? t(lang, 'syncSyncing')
      : status === 'pending'
        ? t(lang, 'syncPending')
        : t(lang, 'syncSynced');

  return (
    <span
      className={`flex items-center gap-1.5 text-xs font-medium ${styles[status]}`}
      aria-live="polite"
      title={label}
    >
      <span
        className={`inline-block h-2 w-2 rounded-full ${
          status === 'synced'
            ? 'bg-teal-500'
            : status === 'syncing'
              ? 'animate-pulse bg-amber-500'
              : 'bg-slate-400'
        }`}
        aria-hidden
      />
      <span className="max-w-[5.5rem] truncate sm:max-w-none">{label}</span>
    </span>
  );
}