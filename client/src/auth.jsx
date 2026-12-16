import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/auth/me').then((r) => setUser(r.user)).catch(() => {}).finally(() => setLoading(false)); }, []);
  const value = {
    user, loading,
    login: async (b) => setUser((await api.post('/auth/login', b)).user),
    register: async (b) => setUser((await api.post('/auth/register', b)).user),
    logout: async () => { await api.post('/auth/logout'); setUser(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
