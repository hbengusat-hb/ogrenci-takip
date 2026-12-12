// Öğretmen hesabı: e-posta + 6 haneli kod, kartsız 7 günlük deneme.
// Gerçek modda Supabase Auth kodu e-postayla gönderir; deneme başlangıcı sunucuda tutulur.
// Demo modda kod ekranda gösterilir, her şey tarayıcıda kalır.
import type { Teacher } from './types';
import { sb } from './backend';

export const TRIAL_DAYS = 7;
const ACC = 'ogrenci-takip-teachers-v1'; const SES = 'ogrenci-takip-session-v1';
const read = <T,>(k: string, f: T): T => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
let pending: { email: string; code: string; expires: number } | null = null;
const norm = (e: string) => e.trim().toLowerCase();
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

const trMsg = (m: string) => /invalid login credentials/i.test(m) ? 'E-posta ya da şifre hatalı. Şifreniz yoksa “Bağlantıyla gir”i kullanın.'
  : /email not confirmed/i.test(m) ? 'E-postanız henüz doğrulanmamış. “Bağlantıyla gir” ile girin.'
  : /password should be|weak/i.test(m) ? 'Şifre en az 6 karakter olmalı.' : /rate|too many|seconds/i.test(m) ? 'Çok sık kod istendi. Bir dakika bekleyip tekrar deneyin.'
  : /expired/i.test(m) ? 'Kodun süresi doldu. Yeni kod isteyin.' : /invalid|token/i.test(m) ? 'Kod hatalı, tekrar deneyin.' : m;

/** Kodu gönderir. Demo modda kodu geri döndürür (ekranda göstermek için). */
export async function requestCode(email: string): Promise<{ demoCode?: string; error?: string }> {
  if (sb) {
    // Ücretsiz planda e-posta şablonu değiştirilemediği için Supabase giriş BAĞLANTISI gönderir;
    // bağlantı bu sayfaya döner ve oturum kendiliğinden açılır. (Şablona {{ .Token }} eklenirse kod da çalışır.)
    const redirect = location.href.split('#')[0];
    const { error } = await sb.auth.signInWithOtp({ email: norm(email), options: { shouldCreateUser: true, emailRedirectTo: redirect } });
    return error ? { error: trMsg(error.message) } : {};
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  pending = { email: norm(email), code, expires: Date.now() + 10 * 60000 };
  return { demoCode: code };
}

/** Kodu doğrular. Profil varsa öğretmeni, yoksa 'profil-gerekli' döner. */
export async function verifyCode(email: string, code: string): Promise<{ teacher?: Teacher; needsProfile?: boolean; error?: string }> {
  if (sb) {
    const { error } = await sb.auth.verifyOtp({ email: norm(email), token: code.trim(), type: 'email' });
    if (error) return { error: trMsg(error.message) };
    const t = await loadSession();
    return t ? { teacher: t } : { needsProfile: true };
  }
  if (!pending || pending.email !== norm(email)) return { error: 'Kod hatalı, tekrar deneyin.' };
  if (Date.now() > pending.expires) return { error: 'Kodun süresi doldu. Yeni kod isteyin.' };
  if (pending.code !== code.trim()) return { error: 'Kod hatalı, tekrar deneyin.' };
  pending = null;
  const ex = read<Teacher[]>(ACC, []).find(a => a.email === norm(email));
  if (ex) { localStorage.setItem(SES, ex.email); return { teacher: ex }; }
  localStorage.setItem(SES, norm(email));
  return { needsProfile: true };
}

export async function createProfile(name: string, emailHint: string): Promise<{ teacher?: Teacher; error?: string }> {
  if (sb) {
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return { error: 'Oturum bulunamadı, tekrar giriş yapın.' };
    const { error } = await sb.from('teachers').insert({ id: u.user.id, email: u.user.email, name: name.trim() });
    if (error) return { error: error.message };
    const t = await loadSession(); return t ? { teacher: t } : { error: 'Profil oluşturulamadı.' };
  }
  const t: Teacher = { id: norm(emailHint), email: norm(emailHint), name: name.trim(), trialStart: new Date().toISOString() };
  localStorage.setItem(ACC, JSON.stringify([...read<Teacher[]>(ACC, []).filter(a => a.email !== t.email), t]));
  localStorage.setItem(SES, t.email);
  return { teacher: t };
}

export async function loadSession(): Promise<Teacher | undefined> {
  if (sb) {
    const { data } = await sb.auth.getSession();
    const user = data.session?.user; if (!user) return undefined;
    const { data: p, error } = await sb.from('teachers').select('id,email,name,trial_start').eq('id', user.id).maybeSingle();
    if (error) throw new Error(/permission/i.test(error.message) ? 'Veritabanı izinleri eksik (izin düzeltme SQL’i çalıştırılmalı).' : error.message);
    return p ? { id: p.id, email: p.email, name: p.name, trialStart: p.trial_start, hasPassword: !!user.user_metadata?.has_password } : undefined;
  }
  const e = localStorage.getItem(SES);
  return e ? read<Teacher[]>(ACC, []).find(a => a.email === e) : undefined;
}

/** Giriş yapılmış ama profili olmayan kullanıcı (ad sorulacak) */
export async function pendingProfileEmail(): Promise<string | undefined> {
  if (sb) { const { data } = await sb.auth.getSession(); return data.session?.user.email ?? undefined; }
  return localStorage.getItem(SES) ?? undefined;
}

export async function logout() { if (sb) await sb.auth.signOut(); localStorage.removeItem(SES); }

export const trialDaysLeft = (t: Teacher) => Math.max(0, Math.ceil((new Date(t.trialStart).getTime() + TRIAL_DAYS * 86400000 - Date.now()) / 86400000));

export function expireTrialForDemo(email: string) {
  localStorage.setItem(ACC, JSON.stringify(read<Teacher[]>(ACC, []).map(a => a.email === email ? { ...a, trialStart: new Date(Date.now() - (TRIAL_DAYS + 1) * 86400000).toISOString() } : a)));
}

/** E-postadaki bağlantıyla (başka sekmede bile) giriş yapılınca haber verir */
export function onSignedIn(cb: () => void) {
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') setTimeout(cb, 0); });
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(email: string, password: string): Promise<{ teacher?: Teacher; needsProfile?: boolean; error?: string }> {
  if (!sb) return { error: 'Demo modda şifre yok, kodla girin.' };
  const { error } = await sb.auth.signInWithPassword({ email: norm(email), password });
  if (error) return { error: trMsg(error.message) };
  const t = await loadSession();
  return t ? { teacher: t } : { needsProfile: true };
}

/** Bir sonraki girişlerde e-posta beklemeden girmek için şifre belirler */
export async function setPassword(password: string): Promise<{ error?: string }> {
  if (!sb) return {};
  if (password.length < 6) return { error: 'Şifre en az 6 karakter olmalı.' };
  const { error } = await sb.auth.updateUser({ password, data: { has_password: true } });
  return error ? { error: trMsg(error.message) } : {};
}
