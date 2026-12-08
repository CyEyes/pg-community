import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';
type ContrastMode = 'normal' | 'high';

interface ThemeContextType {
  theme: Theme;
  effectiveTheme: 'light' | 'dark';
  contrastMode: ContrastMode;
  setTheme: (theme: Theme) => void;
  setContrastMode: (mode: ContrastMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'system',
  storageKey = 'privaguard-theme',
}) => {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return defaultTheme;
    
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored && ['light', 'dark', 'system'].includes(stored)) {
        return stored as Theme;
      }
    } catch (e) {
      console.error('Error reading theme from localStorage:', e);
    }
    
    return defaultTheme;
  });
  
  const [contrastMode, setContrastMode] = useState<ContrastMode>(() => {
    if (typeof window === 'undefined') return 'normal';
    
    try {
      const stored = localStorage.getItem(`${storageKey}-contrast`);
      if (stored && ['normal', 'high'].includes(stored)) {
        return stored as ContrastMode;
      }
    } catch (e) {
      console.error('Error reading contrast mode from localStorage:', e);
    }
    
    // Check system preference
    if (window.matchMedia('(prefers-contrast: high)').matches) {
      return 'high';
    }
    
    return 'normal';
  });
  
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  
  const effectiveTheme = theme === 'system' ? systemTheme : theme;
  
  // Apply theme and contrast mode to document root
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark', 'contrast-normal', 'contrast-high');
    root.classList.add(effectiveTheme);
    root.classList.add(`contrast-${contrastMode}`);
    
    // Also set color-scheme for native elements
    root.style.colorScheme = effectiveTheme;
    
    // Update meta theme-color
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        'content',
        effectiveTheme === 'dark' ? '#1f2937' : '#ffffff'
      );
    }
  }, [effectiveTheme, contrastMode]);
  
  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);
  
  // Persist theme preference
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, theme);
    } catch (e) {
      console.error('Error saving theme to localStorage:', e);
    }
  }, [theme, storageKey]);
  
  // Persist contrast mode preference
  useEffect(() => {
    try {
      localStorage.setItem(`${storageKey}-contrast`, contrastMode);
    } catch (e) {
      console.error('Error saving contrast mode to localStorage:', e);
    }
  }, [contrastMode, storageKey]);
  
  const value = React.useMemo(
    () => ({
      theme,
      effectiveTheme,
      contrastMode,
      setTheme,
      setContrastMode,
    }),
    [theme, effectiveTheme, contrastMode]
  );
  
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

// Theme utilities
export const themes = {
  light: {
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    gray: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
    background: '#ffffff',
    foreground: '#000000',
    card: '#ffffff',
    'card-foreground': '#000000',
    popover: '#ffffff',
    'popover-foreground': '#000000',
    secondary: '#f3f4f6',
    'secondary-foreground': '#111827',
    muted: '#f9fafb',
    'muted-foreground': '#6b7280',
    accent: '#f3f4f6',
    'accent-foreground': '#111827',
    destructive: '#ef4444',
    'destructive-foreground': '#ffffff',
    border: '#e5e7eb',
    input: '#e5e7eb',
    ring: '#3b82f6',
  },
  dark: {
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    gray: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
    background: '#000000',
    foreground: '#ffffff',
    card: '#111827',
    'card-foreground': '#ffffff',
    popover: '#1f2937',
    'popover-foreground': '#ffffff',
    secondary: '#374151',
    'secondary-foreground': '#f9fafb',
    muted: '#1f2937',
    'muted-foreground': '#9ca3af',
    accent: '#374151',
    'accent-foreground': '#ffffff',
    destructive: '#dc2626',
    'destructive-foreground': '#ffffff',
    border: '#374151',
    input: '#374151',
    ring: '#3b82f6',
  },
};

// Theme hook for accessing current theme colors
export const useThemeColors = () => {
  const { effectiveTheme } = useTheme();
  return themes[effectiveTheme];
};