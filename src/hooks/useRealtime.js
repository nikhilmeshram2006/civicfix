import { useEffect, useRef, useState } from 'react';
import { realtimeService } from '../services/realtimeService';

export function useRealtimeRefresh(callback, debounceMs = 150) {
  const cbRef = useRef(callback);

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let timer = null;
    const unsubscribe = realtimeService.subscribe(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        cbRef.current?.();
      }, debounceMs);
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [debounceMs]);
}

export function useRealtimeStatus() {
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    return realtimeService.subscribeStatus(setStatus);
  }, []);

  return status;
}
