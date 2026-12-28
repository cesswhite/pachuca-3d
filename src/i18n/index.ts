import es from './es.json';
import nhe from './nhe.json';
import en from './en.json';
import pt from './pt.json';

export type Locale = 'es' | 'nhe' | 'en' | 'pt';
export type MessageKey = keyof typeof es;

export interface LocaleMeta {
  code: Locale;
  short: string;
  label: string;
  intl: string;
}

export const SUPPORTED_LOCALES: readonly LocaleMeta[] = [
  { code: 'es', short: 'ES', label: 'Español', intl: 'es-MX' },
  { code: 'nhe', short: 'NAH', label: 'Nahuatl (Huasteca)', intl: 'es-MX' },
  { code: 'en', short: 'EN', label: 'English', intl: 'en-US' },
  { code: 'pt', short: 'PT', label: 'Português', intl: 'pt-BR' },
] as const;

export const DEFAULT_LOCALE: Locale = 'es';
export const STORAGE_KEY = 'pachuca3d-lang';

const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  es,
  nhe: nhe as Record<MessageKey, string>,
  en: en as Record<MessageKey, string>,
  pt: pt as Record<MessageKey, string>,
};

const LOCALE_META_MAP: Record<Locale, LocaleMeta> = {
  es: SUPPORTED_LOCALES[0],
  nhe: SUPPORTED_LOCALES[1],
  en: SUPPORTED_LOCALES[2],
  pt: SUPPORTED_LOCALES[3],
};

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (v === 'es' || v.startsWith('es-')) return 'es';
  if (v === 'nhe' || v === 'nah' || v.startsWith('nhe-') || v.startsWith('nah-')) return 'nhe';
  if (v === 'en' || v.startsWith('en-')) return 'en';
  if (v === 'pt' || v.startsWith('pt-')) return 'pt';
  return null;
}

function readUrlLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeLocale(params.get('lang'));
  } catch {
    return null;
  }
}

function readStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

let currentLocale: Locale = readUrlLocale() ?? readStoredLocale() ?? DEFAULT_LOCALE;
const listeners = new Set<(locale: Locale) => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export function getLocaleMeta(locale: Locale = currentLocale): LocaleMeta {
  return LOCALE_META_MAP[locale];
}

export function setLocale(next: Locale, options?: { syncUrl?: boolean; persist?: boolean }): void {
  const syncUrl = options?.syncUrl ?? true;
  const persist = options?.persist ?? true;
  const changed = next !== currentLocale;
  currentLocale = next;

  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignorar si almacenamiento local no está disponible (modo privado / sandbox).
    }
  }

  if (syncUrl && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', next);
      window.history.replaceState(window.history.state, '', url.toString());
    } catch {
      // Ignorar si la URL no permite replaceState.
    }
  }

  if (changed) {
    for (const fn of listeners) fn(next);
  }
}

export function initLocale(): Locale {
  const fromUrl = readUrlLocale();
  const fromStorage = readStoredLocale();
  const resolved = fromUrl ?? fromStorage ?? DEFAULT_LOCALE;
  currentLocale = resolved;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = resolved;
  }
  if (fromUrl && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignorar si almacenamiento local no está disponible.
    }
  }
  return resolved;
}

export function onLocaleChange(fn: (locale: Locale) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const dict = MESSAGES[currentLocale] ?? es;
  let text = dict[key] ?? es[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function formatLocaleCount(n: number): string {
  return new Intl.NumberFormat(getLocaleMeta().intl).format(n);
}

export function formatLocaleHeight(h: number | null | undefined): string {
  if (h === null || h === undefined || !Number.isFinite(h)) return t('detail.noHeight');
  return `${new Intl.NumberFormat(getLocaleMeta().intl, { maximumFractionDigits: 1 }).format(h)} m`;
}

/** Construye hijos DOM seguros a partir de una plantilla con `{token}`, sin innerHTML. */
export function renderTemplateNodes(
  template: string,
  slots: Record<string, () => Node>,
): Node[] {
  const parts = template.split(/(\{[a-zA-Z0-9_]+\})/g);
  const nodes: Node[] = [];
  for (const part of parts) {
    if (!part) continue;
    const match = part.match(/^\{([a-zA-Z0-9_]+)\}$/);
    if (match && match[1] in slots) {
      nodes.push(slots[match[1]]());
    } else {
      nodes.push(document.createTextNode(part));
    }
  }
  return nodes;
}
