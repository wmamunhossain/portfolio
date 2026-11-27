import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

type ThemePreference = 'light' | 'dark' | 'system';
const STORAGE_KEY = 'theme';

function readStored(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function store(value: ThemePreference): void {
  try {
    if (value === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }
}

/**
 * Light/dark theme. With no saved choice the site follows the OS setting;
 * the toggle saves an explicit choice in localStorage.
 * index.html applies the saved choice before Angular boots, so there is no flash.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>(readStored());
  readonly isDark = computed(
    () => this.preference() === 'dark' || (this.preference() === 'system' && this.systemDark()),
  );

  constructor() {
    this.media?.addEventListener('change', (event) => this.systemDark.set(event.matches));

    effect(() => {
      const preference = this.preference();
      if (preference === 'system') this.root.removeAttribute('data-theme');
      else this.root.setAttribute('data-theme', preference);
      store(preference);
    });
  }

  toggle(): void {
    this.preference.set(this.isDark() ? 'light' : 'dark');
  }
}
