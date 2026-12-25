import { useState } from 'react';
import { exportTransactionsCsv, downloadText } from '../lib/storage';
import { pullFromSheets, pushToSheets } from '../lib/sheetsSync';
import { t } from '../i18n';
import type { AppSettings, AppState, Lang } from '../types';
import codeGs from '../../google-apps-script/Code.gs?raw';

interface Props {
  state: AppState;
  lang: Lang;
  setSettings: (p: Partial<AppSettings>) => void;
  replaceState: (s: AppState) => void;
}

export function SettingsPage({ state, lang, setSettings, replaceState }: Props) {
  const [status, setStatus] = useState('');

  const runTest = async () => {
    try {
      setStatus('...');
      await pullFromSheets(state.settings.googleSheetsUrl);
      setStatus(lang === 'ar' ? 'الاتصال تمام' : 'Connection OK');
    } catch (e) {
      setStatus(String(e));
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="mb-3 font-semibold">{t(lang, 'language')}</h2>
        <form className="flex gap-2">
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 ${state.settings.lang === 'ar' ? 'bg-teal-700 text-white' : 'border'}`}
            onClick={() => setSettings({ lang: 'ar' })}
          >
            العربية
          </button>
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 ${state.settings.lang === 'en' ? 'bg-teal-700 text-white' : 'border'}`}
            onClick={() => setSettings({ lang: 'en' })}
          >
            English
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="mb-3 font-semibold">{t(lang, 'theme')}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 ${state.settings.theme === 'light' ? 'bg-teal-700 text-white' : 'border'}`}
            onClick={() => setSettings({ theme: 'light' })}
          >
            {t(lang, 'light')}
          </button>
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 ${state.settings.theme === 'dark' ? 'bg-teal-700 text-white' : 'border'}`}
            onClick={() => setSettings({ theme: 'dark' })}
          >
            {t(lang, 'dark')}
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <label className="mb-2 block font-semibold">{t(lang, 'currency')}</label>
        <input
          className="w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={state.settings.currencySymbol}
          onChange={(e) => setSettings({ currencySymbol: e.target.value, currency: 'EGP' })}
        />
        <label className="mt-3 block text-sm">{lang === 'ar' ? 'أشهر التغطية' : 'Runway months'}</label>
        <input
          type="number"
          className="w-full rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-800"
          value={state.settings.runwayMonthsTarget}
          onChange={(e) => setSettings({ runwayMonthsTarget: parseInt(e.target.value, 10) || 3 })}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="mb-2 font-semibold">{t(lang, 'googleSync')}</h2>
        <input
          className="mb-2 w-full rounded-lg border p-2 text-sm dark:border-slate-600 dark:bg-slate-800"
          placeholder={t(lang, 'pasteUrl')}
          value={state.settings.googleSheetsUrl}
          onChange={(e) => setSettings({ googleSheetsUrl: e.target.value })}
        />
        <label className="mb-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={state.settings.autoSync}
            onChange={(e) => setSettings({ autoSync: e.target.checked })}
          />
          {t(lang, 'autoSync')}
        </label>
        <p className="mb-2 text-xs text-slate-500">{status}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={runTest}>
            {t(lang, 'testConnection')}
          </button>
          <button
            type="button"
            className="rounded-lg border px-3 py-2 text-sm"
            onClick={() => pushToSheets(state.settings.googleSheetsUrl, state).then(() => setStatus('Pushed')).catch(setStatus)}
          >
            {t(lang, 'push')}
          </button>
          <button
            type="button"
            className="rounded-lg border px-3 py-2 text-sm"
            onClick={() =>
              pullFromSheets(state.settings.googleSheetsUrl)
                .then(replaceState)
                .then(() => setStatus('Pulled'))
                .catch(setStatus)
            }
          >
            {t(lang, 'pull')}
          </button>
          <button
            type="button"
            className="rounded-lg border px-3 py-2 text-sm"
            onClick={() => navigator.clipboard.writeText(codeGs)}
          >
            {t(lang, 'copyCode')}
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <button
          type="button"
          className="rounded-xl border py-3"
          onClick={() =>
            downloadText('hisabi-transactions.csv', exportTransactionsCsv(state.transactions), 'text/csv')
          }
        >
          {t(lang, 'exportCsv')}
        </button>
        <button
          type="button"
          className="rounded-xl border py-3"
          onClick={() =>
            downloadText('hisabi-backup.json', JSON.stringify(state, null, 2), 'application/json')
          }
        >
          {t(lang, 'exportJson')}
        </button>
        <label className="rounded-xl border py-3 text-center">
          {t(lang, 'importJson')}
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              f.text().then((txt) => replaceState(JSON.parse(txt) as AppState));
            }}
          />
        </label>
      </section>
    </div>
  );
}