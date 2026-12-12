// Öğretmen hesabı: e-posta + doğrulama kodu, kartsız 7 günlük deneme.
// ÖNEMLİ: Sunucu olmadığı için kod gerçekten e-postaya gitmiyor; ekranda
// "demo gelen kutusu" olarak gösteriliyor. requestCode/verifyCode ileride
// bir sunucuya (ör. Supabase Auth / Firebase) bağlanacak.
import type { Teacher } from './types';

export const TRIAL_DAYS = 7;
const ACC = 'ogrenci-takip-teachers-v1'; const SES = 'ogrenci-takip-session-v1';
const read = <T,>(k: string, f: T): T => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
let pending: { email: string; code: string; expires: number } | null = null;
const norm = (e: string) => e.trim().toLowerCase();

export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
export function requestCode(email: string) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  pending = { email: norm(email), code, expires: Date.now() + 10 * 60000 };
  return code; // demo: gerçekte istemciye dönmez
}
export function verifyCode(email: string, code: string): 'ok' | 'wrong' | 'expired' {
  if (!pending || pending.email !== norm(email)) return 'wrong';
  if (Date.now() > pending.expires) return 'expired';
  if (pending.code !== code.trim()) return 'wrong';
  pending = null; return 'ok';
}
export const findTeacher = (email: string) => read<Teacher[]>(ACC, []).find(a => a.email === norm(email));
export function createTeacher(email: string, name: string): Teacher {
  const t: Teacher = { email: norm(email), name: name.trim(), trialStart: new Date().toISOString() };
  localStorage.setItem(ACC, JSON.stringify([...read<Teacher[]>(ACC, []).filter(a => a.email !== t.email), t])); return t;
}
export const trialDaysLeft = (t: Teacher) => Math.max(0, Math.ceil((new Date(t.trialStart).getTime() + TRIAL_DAYS * 86400000 - Date.now()) / 86400000));
export const saveSession = (email: string | null) => email ? localStorage.setItem(SES, email) : localStorage.removeItem(SES);
export const loadSession = () => { const e = localStorage.getItem(SES); return e ? findTeacher(e) : undefined; };
export function expireTrialForDemo(email: string) {
  localStorage.setItem(ACC, JSON.stringify(read<Teacher[]>(ACC, []).map(a => a.email === email ? { ...a, trialStart: new Date(Date.now() - (TRIAL_DAYS + 1) * 86400000).toISOString() } : a)));
}
