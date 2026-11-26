// Per-viewer conveniences only (pins, last voice, drafts). Never required state.

export interface Pin { id: string; role: string; note?: string; }

/**
 * Pinned voices come from an optional, git-ignored `public/pins.json`
 * (see `public/pins.example.json`), so personal voice IDs never ship in the repo.
 */
export async function loadPins(): Promise<Pin[]> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}pins.json`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.filter((p) => p && typeof p.id === 'string' && typeof p.role === 'string') : [];
  } catch {
    return [];
  }
}

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`voice-magazine.${key}`);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try { localStorage.setItem(`voice-magazine.${key}`, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
