import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Db } from './types';
import { makeSeed } from './seed';
import { isLive } from './backend';

// Gerçek modda öğrenciler sunucudan gelir; diğer kayıtlar (program, soru, kitap, aday) şimdilik bu cihazda.
const KEY = isLive ? 'ogrenci-takip-live-v1' : 'ogrenci-takip-db-v7';
const empty = (): Db => ({ students: [], tasks: [], questions: [], books: [], candidates: [] });
const fresh = () => isLive ? empty() : makeSeed();
function load(): Db { try { const r = localStorage.getItem(KEY); if (r) return { ...empty(), ...JSON.parse(r) }; } catch { /* */ } return fresh(); }

interface Store { db: Db; update: (fn: (db: Db) => Db) => void; reset: () => void }
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(db)); }, [db]);
  useEffect(() => { // başka sekmede (ör. öğrenci bağlantısı) yapılan değişiklikleri al
    const h = (e: StorageEvent) => { if (e.key === KEY && e.newValue) setDb(JSON.parse(e.newValue)); };
    window.addEventListener('storage', h); return () => window.removeEventListener('storage', h);
  }, []);
  return <Ctx.Provider value={{ db, update: fn => setDb(p => fn(p)), reset: () => setDb(fresh()) }}>{children}</Ctx.Provider>;
}
export function useStore() { const s = useContext(Ctx); if (!s) throw new Error('StoreProvider yok'); return s; }
