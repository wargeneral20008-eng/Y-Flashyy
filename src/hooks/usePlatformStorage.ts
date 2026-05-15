import { useState, useEffect, useCallback } from 'react';
import { Preferences } from '@capacitor/preferences';

export function usePlatformStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const { value } = await Preferences.get({ key });
        if (mounted && value !== null) {
          setStoredValue(JSON.parse(value));
        }
      } catch (error) {
        console.warn(`Error reading key "${key}":`, error);
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };
    load();
    return () => { mounted = false; };
  }, [key]);

  const setValue = useCallback(async (value: T | ((val: T) => T)) => {
    let newValue: T;
    setStoredValue((prev) => {
      newValue = value instanceof Function ? value(prev) : value;
      return newValue;
    });
    
    // We just wait for the state setter callback to evaluate `newValue` synchronously
    // Then we write to Preferences
    try {
      // Actually we need to ensure newValue is evaluated. A better pattern:
      const valToWrite = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valToWrite);
      await Preferences.set({ key, value: JSON.stringify(valToWrite) });
    } catch (err) {
      console.warn(`Error setting key "${key}":`, err);
    }
  }, [key, storedValue]);

  return [storedValue, setValue, isLoaded] as const;
}
