import { useEffect } from 'react';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ lang, message, onUndo, onDismiss }: Props) {
  useEffect(() => {
    const id = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(id);
  }, [onDismiss]);

  return (
    <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] inset-x-4 z-50 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-slate-600/80 bg-slate-800/95 px-4 py-3 text-sm text-white shadow-xl backdrop-blur">
      <span>{message}</span>
      <button
        type="button"
        className="shrink-0 rounded-lg bg-teal-600 px-3 py-1.5 font-semibold text-white"
        onClick={() => {
          onUndo();
          onDismiss();
        }}
      >
        {lang === 'ar' ? 'تراجع' : 'Undo'}
      </button>
    </div>
  );
}