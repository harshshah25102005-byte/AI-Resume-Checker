import { useCallback, useEffect, useState } from 'react';

async function request(path, opts = {}) {
  const res = await fetch('/api' + path, { credentials: 'include', ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status });
  return data;
}
const json = (method) => (path, body) =>
  request(path, body instanceof FormData ? { method, body } : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });

export const api = { get: (p) => request(p), post: json('POST'), del: (p) => request(p, { method: 'DELETE' }) };

export function useFetch(path) {
  const [state, set] = useState({ data: null, error: null, loading: !!path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return set({ data: null, error: null, loading: false });
    let live = true;
    set((s) => ({ ...s, loading: true, error: null }));
    api.get(path)
      .then((data) => live && set({ data, error: null, loading: false }))
      .catch((e) => live && set({ data: null, error: e.message, loading: false }));
    return () => { live = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
