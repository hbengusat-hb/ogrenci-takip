import { useState } from 'react';
import { createTeacher, findTeacher, isValidEmail, requestCode, verifyCode, TRIAL_DAYS } from '../data/auth';
import type { Teacher } from '../data/types';

export function Auth({ onDone }: { onDone: (t: Teacher) => void }) {
  const [step, setStep] = useState<'email' | 'code' | 'name'>('email');
  const [email, setEmail] = useState(''); const [code, setCode] = useState(''); const [name, setName] = useState('');
  const [sent, setSent] = useState(''); const [err, setErr] = useState('');
  const send = () => { if (!isValidEmail(email)) return setErr('Geçerli bir e-posta adresi yazın.'); setErr(''); setSent(requestCode(email)); setCode(''); setStep('code'); };
  const check = () => {
    const r = verifyCode(email, code);
    if (r === 'expired') return setErr('Kodun süresi doldu. Yeni kod isteyin.');
    if (r === 'wrong') return setErr('Kod hatalı, tekrar deneyin.');
    setErr(''); const ex = findTeacher(email); if (ex) onDone(ex); else setStep('name');
  };
  return (
    <div className="login">
      <div className="logo">📘</div><h1>Öğrenci Takip</h1>
      {step === 'email' && (<>
        <p className="muted">E-postanızla kayıt olun veya giriş yapın. Kayıtta <b>{TRIAL_DAYS} günlük ücretsiz deneme</b> başlar, kart bilgisi istenmez.</p>
        <div className="card form">
          <label>E-posta<input type="email" autoFocus value={email} placeholder="ornek@mail.com" onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" onClick={send}>Doğrulama kodu gönder</button>
        </div>
      </>)}
      {step === 'code' && (<>
        <p className="muted"><b>{email}</b> adresine 6 haneli kod gönderdik.</p>
        <div className="demo-inbox">📨 <b>Demo gelen kutusu:</b> kodunuz <code>{sent}</code><br /><small>Sunucu bağlanınca kod gerçekten e-postayla gidecek.</small></div>
        <div className="card form">
          <label>Doğrulama kodu<input className="code" inputMode="numeric" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && check()} /></label>
          {err && <div className="error">{err}</div>}
          <button className="btn wide" onClick={check} disabled={code.length !== 6}>Giriş yap</button>
          <div className="row"><button className="link" onClick={() => setStep('email')}>E-postayı değiştir</button><button className="link" onClick={send}>Kodu tekrar gönder</button></div>
        </div>
      </>)}
      {step === 'name' && (<>
        <p className="muted">Hoş geldiniz! Deneme süreniz başlıyor. Velilere giden raporlarda görünecek adınız:</p>
        <div className="card form">
          <label>Adınız soyadınız<input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="ör. Selin Arslan" onKeyDown={e => e.key === 'Enter' && name.trim() && onDone(createTeacher(email, name))} /></label>
          <button className="btn wide" disabled={!name.trim()} onClick={() => onDone(createTeacher(email, name))}>Başla</button>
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
