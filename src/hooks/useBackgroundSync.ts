import { useCallback, useEffect, useRef, useState } from 'react';
import { pullFromSheets, pushToSheets } from '../lib/sheetsSync';
import {
  decideStartupSync,
  hasFinanceData,
  hydrateLocalFromRemote,
  normalizeRemoteState,
  readPendingSync,
  SYNC_DEBOUNCE_MS,
  writePendingSync,
} from '../lib/syncPolicy';
import type { AppState, SyncStatus } from '../types';

interface Options {
  state: AppState;
  replaceState: (next: AppState) => void;
}

export function useBackgroundSync({ state, replaceState }: Options): SyncStatus {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    readPendingSync() ? 'pending' : 'synced'
  );

  const bootstrapped = useRef(false);
  const bootstrapOnce = useRef<Promise<void> | null>(null);
  const skipDebouncedPush = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const url = state.settings.googleSheetsUrl?.trim() ?? '';
  const autoSyncEnabled = state.settings.autoSync && url.length > 0;

  const runPush = useCallback(async (snapshot: AppState) => {
    const pushUrl = snapshot.settings.googleSheetsUrl?.trim();
    if (!pushUrl || !snapshot.settings.autoSync) return;
    if (!navigator.onLine) {
      writePendingSync(true);
      setSyncStatus('pending');
      return;
    }
    setSyncStatus('syncing');
    try {
      await pushToSheets(pushUrl, snapshot);
      writePendingSync(false);
      setSyncStatus('synced');
    } catch {
      writePendingSync(true);
      setSyncStatus('pending');
    }
  }, []);

  const retryPending = useCallback(() => {
    if (!autoSyncEnabled) return;
    if (!readPendingSync()) return;
    void runPush(stateRef.current);
  }, [autoSyncEnabled, runPush]);

  useEffect(() => {
    if (bootstrapped.current) return;

    if (!autoSyncEnabled) {
      bootstrapped.current = true;
      return;
    }

    if (!bootstrapOnce.current) {
      bootstrapOnce.current = (async () => {
        if (!navigator.onLine) {
          if (readPendingSync()) setSyncStatus('pending');
          return;
        }

        setSyncStatus('syncing');
        const local = stateRef.current;
        try {
          const remoteRaw = await pullFromSheets(url);
          const remote = normalizeRemoteState(remoteRaw);
          const action = decideStartupSync(local, remote);

          if (action.type === 'hydrate') {
            skipDebouncedPush.current += 1;
            replaceState(hydrateLocalFromRemote(local, action.remote));
            writePendingSync(false);
            setSyncStatus('synced');
          } else if (action.type === 'push') {
            await runPush(local);
          } else {
            writePendingSync(false);
            setSyncStatus('synced');
          }
        } catch {
          if (hasFinanceData(local)) {
            writePendingSync(true);
            setSyncStatus('pending');
          } else {
            setSyncStatus('synced');
          }
        }
      })();
    }

    void bootstrapOnce.current.finally(() => {
      bootstrapped.current = true;
    });
  }, [autoSyncEnabled, replaceState, runPush, url]);

  useEffect(() => {
    if (!autoSyncEnabled) return;
    if (!bootstrapped.current) return;
    if (skipDebouncedPush.current > 0) {
      skipDebouncedPush.current -= 1;
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      void runPush(stateRef.current);
    }, SYNC_DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [state, autoSyncEnabled, runPush]);

  useEffect(() => {
    if (!autoSyncEnabled) return;
    const onOnline = () => retryPending();
    const onVis = () => {
      if (document.visibilityState === 'visible') retryPending();
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [autoSyncEnabled, retryPending]);

  return syncStatus;
}