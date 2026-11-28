import { isSupabaseConfigured, supabase } from '../lib/supabase';

const listeners = new Set();
const statusListeners = new Set();
let currentStatus = 'connecting';
let initialized = false;
let eventSource = null;
let broadcastChannel = null;
let supabaseChannel = null;

function setStatus(nextStatus) {
  if (currentStatus === nextStatus) return;
  currentStatus = nextStatus;
  statusListeners.forEach((fn) => fn(currentStatus));
}

function emit(payload) {
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

function ensureStarted() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (isSupabaseConfigured && supabase) {
    supabaseChannel = supabase
      .channel('civicfix-realtime')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        emit({ type: 'supabase_change', table: payload.table, ts: Date.now() });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setStatus('connected');
        else setStatus('connecting');
      });
    return;
  }

  if (typeof BroadcastChannel !== 'undefined') {
    broadcastChannel = new BroadcastChannel('civicfix_realtime_channel');
    broadcastChannel.onmessage = (event) => {
      emit(event.data || { type: 'broadcast_update', ts: Date.now() });
    };
  }

  if (typeof EventSource !== 'undefined') {
    const connectSSE = () => {
      try {
        eventSource = new EventSource('/api/events');
        eventSource.addEventListener('connected', () => setStatus('connected'));
        eventSource.addEventListener('update', (event) => {
          let payload = { type: 'sse_update', ts: Date.now() };
          try {
            payload = JSON.parse(event.data);
          } catch {
            // keep default payload
          }
          emit(payload);
        });
        eventSource.onerror = () => {
          setStatus('connecting');
        };
      } catch {
        setStatus('connecting');
      }
    };
    connectSSE();
  }
}

export const realtimeService = {
  subscribe(listener) {
    ensureStarted();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  subscribeStatus(listener) {
    ensureStarted();
    statusListeners.add(listener);
    listener(currentStatus);
    return () => {
      statusListeners.delete(listener);
    };
  },

  notifyLocalWrite(reason = 'mutation') {
    const payload = { type: 'local_mutation', reason, ts: Date.now() };
    emit(payload);
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage(payload);
      } catch {
        // ignore
      }
    }
  },
};
