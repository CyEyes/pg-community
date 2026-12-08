import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
const getToken = () => localStorage.getItem('authToken');

// Define available languages
export type Language = 'en' | 'vi' | 'ko' | 'zh';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tHasKey: (key: string) => boolean;
}

const defaultLanguage: Language = 'vi';

const LanguageContext = createContext<LanguageContextType>({
  language: defaultLanguage,
  setLanguage: () => {},
  t: (key: string) => key,
  tHasKey: () => false,
});

// Load translations dynamically
const loadTranslations = async (lang: Language) => {
  try {
    const translations = await import(`../i18n/${lang}.json`);
    return translations.default;
  } catch (error) {
    console.error(`Failed to load translations for ${lang}:`, error);
    return {};
  }
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  // Get initial language from localStorage or use browser language or default
  const getInitialLanguage = (): Language => {
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage && (['en', 'vi', 'ko', 'zh'] as string[]).includes(savedLanguage)) {
      return savedLanguage as Language;
    }

    // Check browser language
    const browserLang = navigator.language.split('-')[0];
    if (browserLang === 'vi') return 'vi';
    if (browserLang === 'ko') return 'ko';
    if (browserLang === 'zh') return 'zh';

    return defaultLanguage;
  };

  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load translations when language changes
  useEffect(() => {
    const loadLanguage = async () => {
      setIsLoading(true);
      const newTranslations = await loadTranslations(language);
      setTranslations(newTranslations);
      localStorage.setItem('language', language);
      setIsLoading(false);

      // Update HTML lang attribute
      document.documentElement.lang = language;
    };

    loadLanguage();
  }, [language]);

  // Set language and remember it on the user profile (fire-and-forget).
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    const token = getToken();
    if (token) {
      fetch(`${process.env.REACT_APP_API_URL || ''}/api/v1/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ preferred_locale: lang }),
      }).catch(() => undefined);
    }
  };

  // Translation function
  const t = (key: string, vars?: Record<string, string | number>): string => {
    if (isLoading) {
      return key; // Return key while loading
    }

    const translated = translations[key];
    let result = translated !== undefined ? translated : key;

    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        result = result.replace(new RegExp(`\\{\\{?${k}\\}?\\}`, 'g'), String(v));
      });
    }

    // Log missing translations in development
    if (translated === undefined && process.env.NODE_ENV === 'development') {
      console.warn(`Missing translation for key: ${key} in ${language}`);
    }

    return result;
  };

  // Check if key exists in translations
  const tHasKey = (key: string): boolean => {
    return !!translations[key];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, tHasKey }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook for accessing the language context
export const useLanguage = () => useContext(LanguageContext);

export default LanguageContext;