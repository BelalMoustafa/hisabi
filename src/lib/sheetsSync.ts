import type { AppState } from '../types';

export async function pullFromSheets(url: string): Promise<AppState> {
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) throw new Error(`Pull failed: ${res.status}`);
  return (await res.json()) as AppState;
}

export async function pushToSheets(url: string, state: AppState): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(state),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Push failed: ${res.status}`);
  let parsed: { ok?: boolean; error?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    return;
  }
  if (parsed.error) throw new Error(parsed.error);
}