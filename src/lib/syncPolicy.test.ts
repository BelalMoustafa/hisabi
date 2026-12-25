import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GOOGLE_SHEETS_URL,
  DEFAULT_SETTINGS,
  type AppState,
} from '../types';
import { emptyState } from './storage';
import {
  decideStartupSync,
  hasFinanceData,
  hydrateLocalFromRemote,
  migrateSheetSettings,
} from './syncPolicy';

describe('migrateSheetSettings', () => {
  it('defaults new settings to dark theme and preconfigured sync', () => {
    expect(DEFAULT_SETTINGS.theme).toBe('dark');
    expect(DEFAULT_SETTINGS.autoSync).toBe(true);
    expect(DEFAULT_SETTINGS.googleSheetsUrl).toBe(DEFAULT_GOOGLE_SHEETS_URL);
  });

  it('fills default Sheets URL and enables autoSync for legacy empty URL', () => {
    const migrated = migrateSheetSettings({
      googleSheetsUrl: '',
      autoSync: false,
      theme: 'light',
    });
    expect(migrated.googleSheetsUrl).toBe(DEFAULT_GOOGLE_SHEETS_URL);
    expect(migrated.autoSync).toBe(true);
    expect(migrated.theme).toBe('light');
  });

  it('respects explicit sync opt-out when URL was empty', () => {
    const migrated = migrateSheetSettings({
      googleSheetsUrl: '',
      autoSync: false,
      syncExplicitlyDisabled: true,
    });
    expect(migrated.googleSheetsUrl).toBe(DEFAULT_GOOGLE_SHEETS_URL);
    expect(migrated.autoSync).toBe(false);
  });

  it('does not override a custom Sheets URL', () => {
    const custom = 'https://example.com/sync';
    const migrated = migrateSheetSettings({
      googleSheetsUrl: custom,
      autoSync: false,
    });
    expect(migrated.googleSheetsUrl).toBe(custom);
    expect(migrated.autoSync).toBe(false);
  });
});

describe('startup sync decisions', () => {
  const localEmpty = emptyState();
  const remoteWithData: AppState = {
    ...emptyState(),
    accounts: [
      {
        id: 'a1',
        name: 'Bank',
        type: 'bank',
        balance: 100,
        currency: 'EGP',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    ],
    settings: { ...DEFAULT_SETTINGS, onboardingComplete: true },
  };

  it('detects finance data', () => {
    expect(hasFinanceData(localEmpty)).toBe(false);
    expect(hasFinanceData(remoteWithData)).toBe(true);
  });

  it('hydrates when remote has data and local is empty', () => {
    expect(decideStartupSync(localEmpty, remoteWithData)).toEqual({
      type: 'hydrate',
      remote: remoteWithData,
    });
  });

  it('pushes when local has data and remote is empty', () => {
    const local = {
      ...localEmpty,
      accounts: remoteWithData.accounts,
    };
    expect(decideStartupSync(local, localEmpty)).toEqual({ type: 'push' });
  });

  it('merge keeps local sync preferences', () => {
    const local: AppState = {
      ...localEmpty,
      settings: {
        ...DEFAULT_SETTINGS,
        theme: 'dark',
        syncExplicitlyDisabled: true,
        autoSync: false,
      },
    };
    const merged = hydrateLocalFromRemote(local, remoteWithData);
    expect(merged.accounts).toHaveLength(1);
    expect(merged.settings.autoSync).toBe(false);
    expect(merged.settings.theme).toBe('dark');
    expect(merged.settings.onboardingComplete).toBe(true);
  });
});