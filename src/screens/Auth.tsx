import { useState } from 'react';
import { createProfile, isValidEmail, requestCode, verifyCode, TRIAL_DAYS } from '../data/auth';
import { isLive } from '../data/backend';
import type { Teacher } from '../data/types';

export function Auth({ onDone, profileEmail }: { onDone: (t: Teacher) => void; profileEmail?: string }) {
  const [step, setStep] = useState<'email' | 'code' | 'name'>(profileEmail ? 'name' : 'email');
  const [email, setEmail] = useState(profileEmail ?? ''); const [code, setCode] = useState(''); const [name, setName] = useState('');
  const [demo, setDemo] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : 'Bağlantı hatası, tekrar deneyin.'); } finally { setBusy(false); } };

  const send = () => { if (!isValidEmail(email)) return setErr('Geçerli bir e-posta adresi yazın.'); run(async () => {
    const r = await requestCode(email); if (r.error) return setErr(r.error);
    setDemo(r.demoCode ?? ''); setCode(''); setStep('code');
  }); };
  const check = () => run(async () => {
    const r = await verifyCode(email, code); if (r.error) return setErr(r.error);
    if (r.teacher) onDone(r.teacher); else setStep('name');
  });
  const finish = () => { if (!name.trim()) return; run(async () => { const r = await createProfile(name, email); if (r.error) return setErr(r.error); onDone(r.teacher!); }); };

  const codeCard = (
<div className="card form">
          <label>Doğrulama kodu<input className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && code.length === 6 && check()} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" onClick={check} disabled={code.length !== 6 || busy}>{busy ? 'Kontrol ediliyor…' : 'Giriş yap'}</button>
          <div className="row"><button className="link" onClick={() => setStep('email')}>E-postayı değiştir</button><button className="link" onClick={send} disabled={busy}>Kodu tekrar gönder</button></div>
        </div>
  );

  return (
    <div className="login">
      <div className="logo">📘</div><h1>Öğrenci Takip</h1>
      {step === 'email' && (<>
        <p className="muted">E-postanızla kayıt olun veya giriş yapın. Kayıtta <b>{TRIAL_DAYS} günlük ücretsiz deneme</b> başlar, kart bilgisi istenmez.</p>
        <div className="card form">
          <label>E-posta<input type="email" inputMode="email" autoComplete="email" autoFocus value={email} placeholder="ornek@mail.com" onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" onClick={send} disabled={busy}>{busy ? 'Gönderiliyor…' : isLive ? 'Giriş bağlantısı gönder' : 'Doğrulama kodu gönder'}</button>
        </div>
        {!isLive && <p className="muted tiny">Demo mod: veriler yalnızca bu tarayıcıda tutulur.</p>}
      </>)}
      {step === 'code' && (<>
        {isLive ? <>
          <div className="card hero"><div className="logo">📩</div><b>{email}</b> adresine giriş bağlantısı gönderdik.
            <p className="muted small">E-postadaki <b>“Sign in”</b> bağlantısına dokunun, uygulama giriş yapmış olarak açılır. E-posta birkaç dakika içinde gelmezse gereksiz (spam) klasörüne bakın.</p></div>
        </> : <p className="muted"><b>{email}</b> adresine 6 haneli bir kod gönderdik.</p>}
        {demo && <div className="demo-inbox">📨 <b>Demo gelen kutusu:</b> kodunuz <code>{demo}</code></div>}
        {isLive
          ? <details><summary className="muted small">E-postada 6 haneli kod varsa buraya yazın</summary>{codeCard}</details>
          : codeCard}
      </>)}
      {step === 'name' && (<>
        <p className="muted">Hoş geldiniz! {TRIAL_DAYS} günlük denemeniz başlıyor. Velilere giden raporlarda görünecek adınız:</p>
        <div className="card form">
          <label>Adınız soyadınız<input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="ör. Selin Arslan" onKeyDown={e => e.key === 'Enter' && finish()} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" disabled={!name.trim() || busy} onClick={finish}>Başla</button>
        </div>
      </>)}
    </div>
  );
}

export function TrialEnded({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="login">
      <div className="logo">⏳</div><h1>Deneme süreniz doldu</h1>
      <p className="muted">{TRIAL_DAYS} günlük ücretsiz deneme sona erdi. Verileriniz saklanıyor; devam etmek için abonelik gerekecek.</p>
      <div className="card form"><button className="btn wide" disabled>Abone ol (yakında)</button><button className="btn ghost wide" onClick={onLogout}>Çıkış yap</button></div>
    </div>
  );
}
