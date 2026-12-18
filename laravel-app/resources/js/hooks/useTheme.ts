import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'theme';
const THEME_EVENT = 'masm-theme-changed';

export function getInitialTheme(): ThemeMode {
    if (typeof window === 'undefined') {
        return 'dark';
    }

    try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') {
            return saved;
        }
    } catch {
        // Ignore storage read errors in restricted contexts
    }

    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function applyThemeToDocument(theme: ThemeMode): void {
    if (typeof document === 'undefined') {
        return;
    }

    document.documentElement.classList.toggle('dark', theme === 'dark');
}

/**
 * Shared dark/light theme state initialized synchronously on the client
 * so layout mounts never flash between default and persisted modes.
 */
export function useTheme() {
    const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

    useEffect(() => {
        applyThemeToDocument(theme);
    }, [theme]);

    useEffect(() => {
        const handleExternalChange = (event: Event) => {
            const custom = event as CustomEvent<ThemeMode>;
            if (custom.detail === 'dark' || custom.detail === 'light') {
                setThemeState(custom.detail);
            }
        };

        const handleStorage = (event: StorageEvent) => {
            if (event.key === THEME_STORAGE_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
                setThemeState(event.newValue);
            }
        };

        window.addEventListener(THEME_EVENT, handleExternalChange);
        window.addEventListener('storage', handleStorage);

        return () => {
            window.removeEventListener(THEME_EVENT, handleExternalChange);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const setTheme = useCallback((nextTheme: ThemeMode) => {
        setThemeState(nextTheme);
        applyThemeToDocument(nextTheme);

        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Ignore storage write errors in restricted contexts
        }

        window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: nextTheme }));
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    }, [theme, setTheme]);

    return { theme, setTheme, toggleTheme };
}
