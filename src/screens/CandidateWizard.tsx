import { useState } from 'react';
import { GRADES, SUBJECTS, uid } from '../data/seed';
import { today } from '../data/dates';
import type { Candidate, FollowUp } from '../data/types';

const STEPS = ['Kimlik', 'İletişim', 'Ek Bilgiler', 'Sezon ve Kurum', 'Notlar', 'Fotoğraf'];
export const SEASONS = ['2025-2026', '2026-2027', '2027-2028', 'Yaz okulu 2027'];
export const BRANCHES = ['Merkez', 'Online'];

export const emptyCandidate = (): Candidate => ({
  id: uid(), createdAt: today(), stage: 'yeni', name: '', grade: '8. Sınıf (LGS)', school: '', subjects: [], goal: '',
  birthDate: '', gender: '', tcNo: '', photo: '', season: '2026-2027', branch: 'Merkez',
  parentName: '', parentPhone: '', email: '', preferredChannel: 'whatsapp', studentPhone: '', address: '',
  nextAction: 'İlk görüşme', nextActionDate: today(), followUps: [], callStatus: 'aranmadi', callResult: '', callDate: '',
  pkg: '', startDate: '', fee: '', preRegDate: '', deposit: false, source: '', tags: [], notes: '',
});

// Fotoğrafı tarayıcıda 320 px'e küçültür (depolamayı şişirmesin)
export function resizePhoto(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 320 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = rej; img.src = url;
  });
}

export function CandidateWizard({ onSave, onCancel }: { onSave: (c: Candidate) => void; onCancel: () => void }) {
  const [c, setC] = useState<Candidate>(emptyCandidate);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [tag, setTag] = useState('');
  const set = (p: Partial<Candidate>) => setC({ ...c, ...p });
  const inp = (k: keyof Candidate, type = 'text', ph = '') => <input type={type} placeholder={ph} value={String(c[k] ?? '')} onChange={e => set({ [k]: e.target.value } as Partial<Candidate>)} />;

  const validate = () => {
    if (step === 0 && !c.name.trim()) return 'Adayın adını soyadını yazın.';
    if (step === 0 && c.tcNo && !/^\d{11}$/.test(c.tcNo)) return 'T.C. kimlik no 11 haneli olmalı (boş bırakabilirsiniz).';
    if (step === 1 && c.parentPhone.replace(/\D/g, '').length < 10) return 'Veli telefonunu yazın, ör. 0532 123 45 67.';
    return '';
  };
  const next = () => { const e = validate(); setErr(e); if (!e) setStep(step + 1); };
  const finish = () => { const e = validate(); if (e) return setErr(e); onSave({ ...c, name: c.name.trim() }); };

  return (
    <div className="card form wizard">
      <div className="row"><b>Yeni aday kaydı</b><button className="link" onClick={onCancel}>Vazgeç</button></div>
      <div className="steps">{STEPS.map((s, i) => <button key={s} className={`${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => i < step && setStep(i)}><i>{i < step ? '✓' : i + 1}</i><span>{s}</span></button>)}</div>
      <h3>{step + 1}. {STEPS[step]}</h3>

      {step === 0 && <>
        <label>Ad soyad *{inp('name', 'text', 'ör. Deniz Aydın')}</label>
        <div className="kv2">
          <label>Doğum tarihi{inp('birthDate', 'date')}</label>
          <label>Cinsiyet<select value={c.gender} onChange={e => set({ gender: e.target.value as Candidate['gender'] })}><option value="">Belirtilmedi</option><option value="kiz">Kız</option><option value="erkek">Erkek</option></select></label>
          <label>Kademe<select value={c.grade} onChange={e => set({ grade: e.target.value })}>{GRADES.map(g => <option key={g}>{g}</option>)}</select></label>
          <label>Okul{inp('school')}</label>
        </div>
        <label>T.C. kimlik no <span className="muted small">(isteğe bağlı)</span><input inputMode="numeric" maxLength={11} value={c.tcNo} onChange={e => set({ tcNo: e.target.value.replace(/\D/g, '') })} /></label>
      </>}

      {step === 1 && <>
        <div className="kv2">
          <label>Veli adı{inp('parentName')}</label>
          <label>Veli telefonu *{inp('parentPhone', 'tel', '0532 123 45 67')}</label>
          <label>Öğrenci telefonu{inp('studentPhone', 'tel')}</label>
          <label>E-posta{inp('email', 'email')}</label>
        </div>
        <label>Adres / semt{inp('address', 'text', 'ör. Kadıköy, Moda')}</label>
        <label>Tercih ettiği kanal<select value={c.preferredChannel} onChange={e => set({ preferredChannel: e.target.value as FollowUp['channel'] })}><option value="whatsapp">WhatsApp</option><option value="telefon">Telefon</option><option value="eposta">E-posta</option><option value="yuzyuze">Yüz yüze</option></select></label>
      </>}

      {step === 2 && <>
        <div><div className="label">İlgilendiği dersler</div><div className="chips">{SUBJECTS.map(s => <button key={s} className={`chip ${c.subjects.includes(s) ? 'on' : ''}`} onClick={() => set({ subjects: c.subjects.includes(s) ? c.subjects.filter(x => x !== s) : [...c.subjects, s] })}>{s}</button>)}</div></div>
        <label>Hedef{inp('goal', 'text', 'ör. LGS’de fen lisesi')}</label>
        <label>Bizi nereden duydu{inp('source', 'text', 'Instagram, tavsiye, broşür…')}</label>
        <div><div className="label">Etiketler</div><div className="chips">{c.tags.map(t => <span key={t} className="chip on">{t} <button className="x" onClick={() => set({ tags: c.tags.filter(x => x !== t) })}>×</button></span>)}
          <input className="tag-input" placeholder="+ etiket, Enter" value={tag} onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && tag.trim()) { set({ tags: [...c.tags, tag.trim()] }); setTag(''); } }} /></div></div>
      </>}

      {step === 3 && <>
        <label>Sezon<select value={c.season} onChange={e => set({ season: e.target.value })}>{SEASONS.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Kurum / şube<input list="branches" value={c.branch} onChange={e => set({ branch: e.target.value })} /><datalist id="branches">{BRANCHES.map(b => <option key={b} value={b} />)}</datalist></label>
      </>}

      {step === 4 && <label>Notlar<textarea rows={6} value={c.notes} onChange={e => set({ notes: e.target.value })} placeholder="İlk izlenim, özel durumlar, veli beklentileri…" /></label>}

      {step === 5 && <div className="photo-step">
        <div className="avatar big">{c.photo ? <img src={c.photo} alt="" /> : c.name.trim().charAt(0) || '?'}</div>
        <label className="btn ghost">📷 Fotoğraf seç<input hidden type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) set({ photo: await resizePhoto(f) }); }} /></label>
        {c.photo && <button className="link danger" onClick={() => set({ photo: '' })}>Kaldır</button>}
        <div className="muted small">İsteğe bağlı. Fotoğraf yalnızca bu cihazda saklanır (sunucu bağlanana kadar).</div>
      </div>}

      {err && <div className="error">{err}</div>}
      <div className="row">
        <button className="btn ghost" disabled={step === 0} onClick={() => { setErr(''); setStep(step - 1); }}>← Geri</button>
        {step < STEPS.length - 1 ? <button className="btn" onClick={next}>İleri →</button> : <button className="btn" onClick={finish}>✓ Kaydı tamamla</button>}
      </div>
    </div>
  );
}
