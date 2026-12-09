export type ColorSchemePreference = 'light dark' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

function getMeta(): HTMLMetaElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector('meta[name="color-scheme"]');
}

export function getOsScheme(): ResolvedScheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getStoredScheme(): 'light' | 'dark' | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function getResolvedScheme(): ResolvedScheme {
  return getStoredScheme() ?? getOsScheme();
}

export function applyColorScheme(pref: ColorSchemePreference): void {
  const meta = getMeta();
  if (meta) {
    meta.content = pref;
  }
}

/**
 * 2-state toggle following Modern Web Guidance:
 * - Target scheme is the opposite of the currently rendered scheme.
 * - If target differs from OS preference, store it literally.
 * - If target matches OS preference, remove stored value so OS stays tracked.
 */
export function toggleColorScheme(): ResolvedScheme {
  const currentRendered = getResolvedScheme();
  const target: ResolvedScheme = currentRendered === 'dark' ? 'light' : 'dark';
  const osScheme = getOsScheme();

  if (target === osScheme) {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures in private modes
    }
    applyColorScheme('light dark');
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, target);
    } catch {
      // Ignore storage failures
    }
    applyColorScheme(target);
  }

  return target;
}

export function initThemeSync(onChange: (resolved: ResolvedScheme) => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    const stored = getStoredScheme();
    applyColorScheme(stored ?? 'light dark');
    onChange(getResolvedScheme());
  };

  const media =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  const handleMedia = () => {
    // Only notify UI icon/label; NEVER erase stored explicit preference
    onChange(getResolvedScheme());
  };

  window.addEventListener('storage', handleStorage);
  media?.addEventListener('change', handleMedia);

  return () => {
    window.removeEventListener('storage', handleStorage);
    media?.removeEventListener('change', handleMedia);
  };
}
