import {
  DEFAULT_GOOGLE_SHEETS_URL,
  DEFAULT_SETTINGS,
  type AppSettings,
  type AppState,
} from '../types';

export const SYNC_DEBOUNCE_MS = 1200;
export const PENDING_SYNC_KEY = 'hisabi-pending-sync';

export function hasFinanceData(state: AppState): boolean {
  return state.accounts.length > 0 || state.transactions.length > 0;
}

/** Apply default Sheets URL / auto-sync for new installs and legacy empty URLs. */
export function migrateSheetSettings(settings: Partial<AppSettings>): AppSettings {
  const merged: AppSettings = { ...DEFAULT_SETTINGS, ...settings };
  const url = merged.googleSheetsUrl?.trim() ?? '';
  if (!url) {
    merged.googleSheetsUrl = DEFAULT_GOOGLE_SHEETS_URL;
    if (!merged.syncExplicitlyDisabled) {
      merged.autoSync = true;
    }
  }
  return merged;
}

export type StartupSyncAction =
  | { type: 'hydrate'; remote: AppState }
  | { type: 'push' }
  | { type: 'none' };

export function decideStartupSync(local: AppState, remote: AppState): StartupSyncAction {
  const localHas = hasFinanceData(local);
  const remoteHas = hasFinanceData(remote);
  if (remoteHas && !localHas) return { type: 'hydrate', remote };
  if (localHas && !remoteHas) return { type: 'push' };
  return { type: 'none' };
}

export function hydrateLocalFromRemote(local: AppState, remote: AppState): AppState {
  return {
    accounts: remote.accounts,
    transactions: remote.transactions,
    savingsBuckets: remote.savingsBuckets.length
      ? remote.savingsBuckets
      : local.savingsBuckets,
    settings: {
      ...DEFAULT_SETTINGS,
      ...remote.settings,
      lang: local.settings.lang,
      theme: local.settings.theme,
      googleSheetsUrl: local.settings.googleSheetsUrl || remote.settings.googleSheetsUrl,
      autoSync: local.settings.autoSync,
      syncExplicitlyDisabled: local.settings.syncExplicitlyDisabled,
    },
  };
}

export function normalizeRemoteState(remote: Partial<AppState>): AppState {
  return {
    accounts: remote.accounts ?? [],
    transactions: remote.transactions ?? [],
    savingsBuckets: remote.savingsBuckets ?? [],
    settings: migrateSheetSettings(remote.settings ?? {}),
  };
}

export function readPendingSync(): boolean {
  try {
    return localStorage.getItem(PENDING_SYNC_KEY) === '1';
  } catch {
    return false;
  }
}

export function writePendingSync(pending: boolean): void {
  try {
    if (pending) localStorage.setItem(PENDING_SYNC_KEY, '1');
    else localStorage.removeItem(PENDING_SYNC_KEY);
  } catch {
    /* ignore */
  }
}