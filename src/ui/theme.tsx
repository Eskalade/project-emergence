// Palette theming. Every rule in styles.css reads a semantic CSS variable, so
// switching a theme is just re-declaring those tokens on <html data-theme>. The
// token values below are the default "Emergence" green; the other four remap them.
import { useEffect, useState } from 'react';

export const THEME_KEY = 'emergence/ui/theme/v1';

export const THEME_LABELS = {
  emergence: 'Emergence',
  midnight: 'Midnight',
  dracula: 'Dracula',
  gruvbox: 'Gruvbox',
  solarized: 'Solarized',
} as const;

export type ThemeId = keyof typeof THEME_LABELS;

const STORAGE = typeof localStorage !== 'undefined' ? localStorage : null;

function storedId(): ThemeId | null {
  const value = STORAGE?.getItem(THEME_KEY);
  return typeof value === 'string' && value in THEME_LABELS
    ? (value as ThemeId)
    : null;
}

export function loadTheme(): ThemeId {
  return storedId() ?? 'emergence';
}

export function persistTheme(theme: ThemeId): void {
  try {
    STORAGE?.setItem(THEME_KEY, theme);
  } catch {
    /* storage unavailable (private mode, SSR) — keep the in-memory default */
  }
}

function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
}

// Apply the persisted theme during module load, before the first paint, so no
// flash of the default palette leaks in while React is still loading.
applyTheme(loadTheme());

export function ThemeSelector() {
  const [value, setValue] = useState<ThemeId>(loadTheme);
  useEffect(() => {
    applyTheme(value);
    persistTheme(value);
  }, [value]);
  return (
    <label className="theme-selector">
      <span className="hint">Theme</span>
      <select
        aria-label="Color theme"
        value={value}
        onChange={(event) => setValue(event.target.value as ThemeId)}
      >
        {Object.entries(THEME_LABELS).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
