import { useEffect, useState } from 'react';

const INTERVAL_MS = 30_000;

export function usePolling<T>(load: () => Promise<T>, onError: (error: unknown) => string, refreshKey = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const next = await load();
        if (!active) return;
        setData(next);
        setError('');
      } catch (error) {
        if (active) setError(onError(error));
      }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [load, onError, refreshKey]);

  return { data, error };
}
