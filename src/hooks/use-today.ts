import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Today's date, updated at midnight and when the app comes back to the foreground. Don't call
 * `new Date()` in a render instead: React Compiler caches it, so it would never change.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const update = () => setToday((current) => (isSameDay(current, new Date()) ? current : new Date()));
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(update, midnight.getTime() - Date.now());
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(timer);
      appState.remove();
    };
  }, [today]);

  return today;
}

function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}
