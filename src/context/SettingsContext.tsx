import { createContext, useContext, ReactNode, useEffect } from 'react';
import { usePlatformStorage } from '../hooks/usePlatformStorage';
import { Settings } from '../types';
import { sounds } from '../lib/sounds';

interface SettingsContextType {
  settings: Settings;
  updateSettings: (newSettings: Partial<Settings>) => void;
  isLoaded: boolean;
}

const defaultSettings: Settings = {
  theme: 'system',
  language: 'en',
  dailyReminder: true,
  soundEffects: true,
  geminiApiKey: '',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings, isLoaded] = usePlatformStorage<Settings>('flashy_settings', defaultSettings);

  const updateSettings = (updates: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  useEffect(() => {
    if (isLoaded) {
      sounds.setEnabled(settings.soundEffects !== false);
    }
  }, [settings.soundEffects, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;

    const root = window.document.documentElement;
    
    // Function to apply theme
    const applyTheme = () => {
      let isDark = false;
      if (settings.theme === 'dark') {
        isDark = true;
      } else if (settings.theme === 'light') {
        isDark = false;
      } else {
        // Native function that determines if your System is light or dark mode
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }

      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      
      root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
      root.lang = settings.language;
    };

    applyTheme();

    // Listen for system theme changes if theme is 'system'
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (settings.theme === 'system') applyTheme();
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [settings.theme, settings.language, isLoaded]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, isLoaded }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

