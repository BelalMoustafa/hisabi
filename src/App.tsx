import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { BottomNav, type Tab } from './components/BottomNav';
import { Onboarding } from './components/Onboarding';
import { VoiceSheet } from './components/VoiceSheet';
import { HomePage } from './pages/HomePage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AdvisorPage } from './pages/AdvisorPage';
import { SettingsPage } from './pages/SettingsPage';
import { calculateIncomeSplit } from './lib/financeEngine';
import { t } from './i18n';
import { SyncIndicator } from './components/SyncIndicator';
import type { Transaction } from './types';

function Shell() {
  const app = useApp();
  const lang = app.settings.lang;
  const [tab, setTab] = useState<Tab>('home');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);

  useEffect(() => {
    const isDark = app.settings.theme === 'dark';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    document.documentElement.style.backgroundColor = isDark ? '#0f172a' : '#f8fafc';
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', isDark ? '#0f172a' : '#0f766e');
  }, [lang, app.settings.theme]);

  if (!app.settings.onboardingComplete) {
    return (
      <Onboarding
        lang={lang}
        currency={app.settings.currency}
        onComplete={app.completeOnboarding}
      />
    );
  }

  const saveTx = (partial: Omit<Transaction, 'id' | 'createdAt'>) => {
    const tx: Transaction = editing
      ? { ...editing, ...partial }
      : {
          ...partial,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
    app.upsertTransaction(tx, editing ?? undefined);
    if (!editing && partial.type === 'income') {
      const split = calculateIncomeSplit(
        partial.amount,
        app.transactions,
        app.settings,
        app.savingsBuckets
      );
      app.applyBucketAmounts(split.perBucket.filter((p) => p.id !== '__emergency__'));
    }
    setEditing(null);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-28 pt-4">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-teal-800 dark:text-teal-400">
          {t(lang, 'appName')}
        </h1>
        {app.settings.autoSync && app.settings.googleSheetsUrl.trim() && (
          <SyncIndicator lang={lang} status={app.syncStatus} />
        )}
      </header>

      {tab === 'home' && <HomePage state={app} lang={lang} />}
      {tab === 'transactions' && (
        <TransactionsPage
          state={app}
          lang={lang}
          onEdit={(tx) => {
            setEditing(tx);
            setVoiceOpen(true);
          }}
          onDelete={app.removeTransaction}
        />
      )}
      {tab === 'advisor' && (
        <AdvisorPage state={app} lang={lang} onApply={app.applyBucketAmounts} />
      )}
      {tab === 'settings' && (
        <SettingsPage
          state={app}
          lang={lang}
          setSettings={app.setSettings}
          replaceState={app.replaceState}
        />
      )}

      <BottomNav lang={lang} tab={tab} onTab={setTab} onMic={() => setVoiceOpen(true)} />

      <VoiceSheet
        open={voiceOpen}
        lang={lang}
        accounts={app.accounts}
        initial={editing}
        onClose={() => {
          setVoiceOpen(false);
          setEditing(null);
        }}
        onConfirm={saveTx}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}