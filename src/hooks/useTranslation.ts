import { useSettings } from '../context/SettingsContext';
import { translations, Language } from '../lib/translations';

export function useTranslation() {
  const { settings } = useSettings();
  const lang = (settings.language as Language) || 'en';

  const t = (key: string): string => {
    const keys = key.split('.');
    let value: any = translations[lang];
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to English
        let fallbackValue: any = translations['en'];
        for (const fbK of keys) {
           if (fallbackValue && typeof fallbackValue === 'object' && fbK in fallbackValue) {
               fallbackValue = fallbackValue[fbK];
           } else {
               return key;
           }
        }
        return typeof fallbackValue === 'string' ? fallbackValue : key;
      }
    }
    return typeof value === 'string' ? value : key;
  };

  return { t, lang };
}
