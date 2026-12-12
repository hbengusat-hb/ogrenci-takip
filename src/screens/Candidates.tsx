import { useState } from 'react';
import { useStore } from '../data/store';
import { GRADES, SUBJECTS, uid } from '../data/seed';
import { studentsApi } from '../data/backend';
import { today, fmt } from '../data/dates';
import type { Candidate, CandidateStage, FollowUp, CallStatus, CallResult } from '../data/types';
import { daysBetween } from '../data/dates';
import { waLink } from '../data/logic';
import { CandidateWizard, SEASONS, resizePhoto } from './CandidateWizard';

export const stageLabel: Record<CandidateStage, string> = { yeni: 'Yeni', gorusuldu: 'Görüşüldü', onkayit: 'Ön kayıt', kayit: 'Kayıt oldu', vazgecti: 'Vazgeçti' };
const channelLabel: Record<FollowUp['channel'], string> = { telefon: '📞 Telefon', whatsapp: '💬 WhatsApp', yuzyuze: '🤝 Yüz yüze', eposta: '✉️ E-posta' };
export const callStatusLabel: Record<CallStatus, string> = { aranmadi: 'Aranmadı', ulasilamadi: 'Ulaşılamadı', ulasildi: 'Ulaşıldı, görüşüldü', 'geri-donus': 'Geri dönüş bekleniyor', randevu: 'Randevu / deneme dersi verildi' };
export const callResultLabel: Record<CallResult, string> = { '': '— (henüz yok)', olumlu: 'Olumlu', dusunuyor: 'Düşünüyor', fiyat: 'Fiyatı yüksek buldu', olumsuz: 'Olumsuz' };

// Son temas: en son görüşme notu, yoksa aranma tarihi, yoksa kayıt tarihi
export function lastContact(c: Candidate) {
  const d = [c.callDate, ...c.followUps.map(f => f.date)].filter(Boolean).sort().at(-1) ?? c.createdAt;
  const days = daysBetween(d, today());
  const closed = c.stage === 'kayit' || c.stage === 'vazgecti';
  const tone = closed ? '' : days <= 3 ? 'good' : days <= 7 ? 'mid' : 'bad';
  const text = days === 0 ? 'Bugün temas edildi' : days === 1 ? 'Dün temas edildi' : `${days} gündür temas yok`;
  return { date: d, days, tone, text: !closed && days > 7 ? `❄️ ${text} · soğuyor` : text, hasContact: c.followUps.length > 0 || !!c.callDate };
}
export function ContactBadge({ c }: { c: Candidate }) { const l = lastContact(c); return <span className={`contact-badge ${l.tone}`}>{l.hasContact ? l.text : `Hiç temas yok · ${l.days} gün önce eklendi`}</span>; }

type Tab = 'takip' | 'profil' | 'iletisim' | 'onkayit' | 'ek';

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label>{label}{children}</label>; }

export function CandidateProfile({ id, onBack, openStudent }: { id: string; onBack: () => void; openStudent: (id: string) => void }) {
  const { db, update } = useStore();
  const c = db.candidates.find(x => x.id === id);
  const [tab, setTab] = useState<Tab>('takip');
  const [fu, setFu] = useState({ channel: 'telefon' as FollowUp['channel'], note: '', callStatus: 'ulasildi' as CallStatus, result: '' as CallResult });
  const [tag, setTag] = useState('');
  if (!c) return null;
  const set = (patch: Partial<Candidate>) => update(d => ({ ...d, candidates: d.candidates.map(x => x.id === id ? { ...x, ...patch } : x) }));
  const inp = (k: keyof Candidate, type = 'text', ph = '') => <input type={type} placeholder={ph} value={String(c[k] ?? '')} onChange={e => set({ [k]: e.target.value } as Partial<Candidate>)} />;
  const addFollowUp = () => {
    if (!fu.note.trim() && fu.callStatus !== 'ulasilamadi') return;
    set({ followUps: [{ id: uid(), date: today(), ...fu, note: fu.note.trim() || callStatusLabel[fu.callStatus] }, ...c.followUps],
      callStatus: fu.callStatus, callResult: fu.result || c.callResult, callDate: today(), stage: c.stage === 'yeni' ? 'gorusuldu' : c.stage });
    setFu({ ...fu, note: '' });
  };
  const convert = async () => {
    if (c.studentId) return openStudent(c.studentId);
    const subjects = c.subjects.length ? c.subjects : ['Matematik'];
    try {
      const st = await studentsApi.create({ name: c.name, grade: c.grade, subjects, parentPhone: c.parentPhone, canLogin: false });
      update(d => ({ ...d, students: [...d.students, st], candidates: d.candidates.map(x => x.id === id ? { ...x, stage: 'kayit', studentId: st.id } : x) }));
      openStudent(st.id);
    } catch (e) { alert('Öğrenci oluşturulamadı: ' + (e instanceof Error ? e.message : '')); }
  };
  const overdue = c.nextActionDate && c.nextActionDate < today() && c.stage !== 'kayit' && c.stage !== 'vazgecti';

  return (
    <>
      <button className="btn ghost small" onClick={onBack}>← Adaylar</button>
      <div className="card hero">
        <ContactBadge c={c} />
        <div className="cand-head"><label className="avatar big" title="Fotoğrafı değiştir">{c.photo ? <img src={c.photo} alt="" /> : c.name.charAt(0)}<input hidden type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) set({ photo: await resizePhoto(f) }); }} /></label>
          <div className="grow"><h2>{c.name}</h2><div className="muted small">{c.grade}{c.school ? ` · ${c.school}` : ''}</div><div className="muted small">{c.season} · {c.branch}</div><div className="muted small">{c.parentName || 'Veli'} · {c.parentPhone || 'telefon yok'}</div></div></div>
        {c.parentPhone && <div className="cand-actions"><a className="btn small" href={waLink(c.parentPhone, `Merhaba ${c.parentName || ''},`)} target="_blank" rel="noreferrer">WhatsApp</a><a className="btn ghost small" href={`tel:${c.parentPhone.replace(/\s/g, '')}`}>Ara</a></div>}
        <div className="label">Son durum</div><div className="stages">{(Object.keys(stageLabel) as CandidateStage[]).map(s => <button key={s} className={`chip ${c.stage === s ? 'on' : ''} stage-${s}`} onClick={() => set({ stage: s })}>{stageLabel[s]}</button>)}</div>
        {c.nextAction && <div className={`flag ${overdue ? '' : 'calm'}`}>⏭ {c.nextAction}{c.nextActionDate && ` · ${fmt(c.nextActionDate)}`}{overdue && ' (gecikti)'}</div>}
      </div>
      <div className="tabs">{([['takip', 'Takip'], ['profil', 'Profil'], ['iletisim', 'İletişim'], ['onkayit', 'Ön Kayıt'], ['ek', 'Ek Bilgiler']] as [Tab, string][]).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'takip' && <>
        <div className="card form"><b>Görüşme kaydı</b>
          <div className="kv2">
            <Field label="Son durum"><select value={c.stage} onChange={e => set({ stage: e.target.value as CandidateStage })}>{(Object.keys(stageLabel) as CandidateStage[]).map(k => <option key={k} value={k}>{stageLabel[k]}</option>)}</select></Field>
            <Field label="Görüşme durumu"><select value={c.callStatus} onChange={e => set({ callStatus: e.target.value as CallStatus })}>{(Object.keys(callStatusLabel) as CallStatus[]).map(k => <option key={k} value={k}>{callStatusLabel[k]}</option>)}</select></Field>
            <Field label="Görüşme sonucu"><select value={c.callResult} onChange={e => set({ callResult: e.target.value as CallResult })}>{(Object.keys(callResultLabel) as CallResult[]).map(k => <option key={k} value={k}>{callResultLabel[k]}</option>)}</select></Field>
            <Field label="Aranma tarihi">{inp('callDate', 'date')}</Field>
          </div>
        </div>
        <div className="card form"><b>Sıradaki adım</b>
          <Field label="Ne yapılacak">{inp('nextAction', 'text', 'ör. Paket teklifini gönder')}</Field>
          <Field label="Ne zaman">{inp('nextActionDate', 'date')}</Field></div>
        <div className="card form"><b>Görüşme notu ekle</b>
          <div className="seg">{(Object.keys(channelLabel) as FollowUp['channel'][]).map(k => <button key={k} className={fu.channel === k ? 'on' : ''} onClick={() => setFu({ ...fu, channel: k })}>{channelLabel[k]}</button>)}</div>
          <div className="kv2">
            <Field label="Görüşme durumu"><select value={fu.callStatus} onChange={e => setFu({ ...fu, callStatus: e.target.value as CallStatus })}>{(Object.keys(callStatusLabel) as CallStatus[]).filter(k => k !== 'aranmadi').map(k => <option key={k} value={k}>{callStatusLabel[k]}</option>)}</select></Field>
            <Field label="Görüşme sonucu"><select value={fu.result} onChange={e => setFu({ ...fu, result: e.target.value as CallResult })}>{(Object.keys(callResultLabel) as CallResult[]).map(k => <option key={k} value={k}>{callResultLabel[k]}</option>)}</select></Field>
          </div>
          <textarea placeholder="Ne konuşuldu?" value={fu.note} onChange={e => setFu({ ...fu, note: e.target.value })} />
          <button className="btn" onClick={addFollowUp}>Notu ekle</button></div>
        <div className="timeline">{c.followUps.map(f => <div className="card" key={f.id}><div className="row"><b>{channelLabel[f.channel]}</b><span className="muted small">{fmt(f.date)}</span></div><div className="gap small">{f.callStatus && <span className="pill">{callStatusLabel[f.callStatus]}</span>}{f.result && <span className={`pill res-${f.result}`}>{callResultLabel[f.result]}</span>}</div><p>{f.note}</p></div>)}
          {!c.followUps.length && <p className="muted small">Henüz görüşme kaydı yok.</p>}</div>
      </>}

      {tab === 'profil' && <div className="card form">
        <Field label="Ad soyad">{inp('name')}</Field>
        <Field label="Kademe"><select value={c.grade} onChange={e => set({ grade: e.target.value })}>{GRADES.map(g => <option key={g}>{g}</option>)}</select></Field>
        <Field label="Okul">{inp('school')}</Field>
        <div><div className="label">İlgilendiği dersler</div><div className="chips">{SUBJECTS.map(s => <button key={s} className={`chip ${c.subjects.includes(s) ? 'on' : ''}`} onClick={() => set({ subjects: c.subjects.includes(s) ? c.subjects.filter(x => x !== s) : [...c.subjects, s] })}>{s}</button>)}</div></div>
        <Field label="Hedef">{inp('goal', 'text', 'ör. LGS’de fen lisesi')}</Field>
        <div className="kv2"><Field label="Doğum tarihi">{inp('birthDate', 'date')}</Field>
          <Field label="Cinsiyet"><select value={c.gender} onChange={e => set({ gender: e.target.value as Candidate['gender'] })}><option value="">Belirtilmedi</option><option value="kiz">Kız</option><option value="erkek">Erkek</option></select></Field>
          <Field label="T.C. kimlik no">{inp('tcNo')}</Field>
          <Field label="Sezon"><select value={c.season} onChange={e => set({ season: e.target.value })}>{SEASONS.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Kurum / şube">{inp('branch')}</Field></div>
      </div>}

      {tab === 'iletisim' && <div className="card form">
        <Field label="Veli adı">{inp('parentName')}</Field>
        <Field label="Veli telefonu">{inp('parentPhone', 'tel', '0532 123 45 67')}</Field>
        <Field label="Öğrenci telefonu">{inp('studentPhone', 'tel')}</Field>
        <Field label="E-posta">{inp('email', 'email')}</Field>
        <Field label="Adres / semt">{inp('address')}</Field>
        <Field label="Tercih ettiği kanal"><select value={c.preferredChannel} onChange={e => set({ preferredChannel: e.target.value as FollowUp['channel'] })}>{(Object.keys(channelLabel) as FollowUp['channel'][]).map(k => <option key={k} value={k}>{channelLabel[k]}</option>)}</select></Field>
      </div>}

      {tab === 'onkayit' && <div className="card form">
        <Field label="Paket">{inp('pkg', 'text', 'ör. Haftada 2 ders + haftalık program')}</Field>
        <Field label="Ücret">{inp('fee', 'text', 'ör. 6.000 ₺ / ay')}</Field>
        <Field label="Ön kayıt tarihi">{inp('preRegDate', 'date')}</Field>
        <Field label="Başlangıç tarihi">{inp('startDate', 'date')}</Field>
        <label className="switch"><input type="checkbox" checked={c.deposit} onChange={e => set({ deposit: e.target.checked })} /><span>Kapora alındı</span></label>
        <div className="gap">
          {c.stage !== 'onkayit' && !c.studentId && <button className="btn ghost" onClick={() => set({ stage: 'onkayit', preRegDate: c.preRegDate || today() })}>Ön kayda al</button>}
          <button className="btn" onClick={convert}>{c.studentId ? 'Öğrenci sayfasına git →' : '✓ Kaydı tamamla, öğrenciye dönüştür'}</button>
        </div>
        {!c.studentId && <div className="muted small">Dönüştürünce ad, kademe, dersler ve veli telefonu öğrenci kaydına aktarılır.</div>}
      </div>}

      {tab === 'ek' && <div className="card form">
        <Field label="Bizi nereden duydu">{inp('source', 'text', 'ör. Instagram, tavsiye')}</Field>
        <div><div className="label">Etiketler</div><div className="chips">{c.tags.map(t => <span key={t} className="chip on">{t} <button className="x" onClick={() => set({ tags: c.tags.filter(x => x !== t) })}>×</button></span>)}
          <input className="tag-input" placeholder="+ etiket" value={tag} onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && tag.trim()) { set({ tags: [...c.tags, tag.trim()] }); setTag(''); } }} /></div></div>
        <Field label="Notlar"><textarea rows={5} value={c.notes} onChange={e => set({ notes: e.target.value })} placeholder="Öğrenci hakkında aklınızda olması gerekenler" /></Field>
        <div className="muted small">Kayıt tarihi: {fmt(c.createdAt)}</div>
      </div>}
    </>
  );
}

export function Candidates({ openId, setOpenId, openStudent }: { openId: string | null; setOpenId: (id: string | null) => void; openStudent: (id: string) => void }) {
  const { db, update } = useStore();
  const [filter, setFilter] = useState<CandidateStage | 'hepsi'>('hepsi');
  const [wizard, setWizard] = useState(false);
  if (openId) return <CandidateProfile id={openId} onBack={() => setOpenId(null)} openStudent={openStudent} />;
  const list = db.candidates.filter(c => filter === 'hepsi' || c.stage === filter).sort((a, b) => { const cl = (x: Candidate) => x.stage === 'kayit' || x.stage === 'vazgecti' ? 1 : 0; return cl(a) - cl(b) || lastContact(b).days - lastContact(a).days; });

  return (
    <>
      {wizard ? <CandidateWizard onCancel={() => setWizard(false)} onSave={c => { update(d => ({ ...d, candidates: [c, ...d.candidates] })); setWizard(false); setOpenId(c.id); }} />
        : <button className="btn wide" onClick={() => setWizard(true)}>+ Yeni Aday Kaydı</button>}
      {(() => { const cold = db.candidates.filter(c => c.stage !== 'kayit' && c.stage !== 'vazgecti' && lastContact(c).days > 7).length; return cold > 0 && <div className="card warn">❄️ <b>{cold} aday soğuyor</b> · 7 günden uzun süredir temas yok. Liste en uzun süredir aranmayandan başlar.</div>; })()}
      <div className="chips">{(['hepsi', ...Object.keys(stageLabel)] as (CandidateStage | 'hepsi')[]).map(s => <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{s === 'hepsi' ? 'Hepsi' : stageLabel[s]} ({s === 'hepsi' ? db.candidates.length : db.candidates.filter(c => c.stage === s).length})</button>)}</div>
      <div className="card">
        {list.map(c => {
          const overdue = c.nextActionDate && c.nextActionDate <= today() && c.stage !== 'kayit' && c.stage !== 'vazgecti';
          return (
            <button className="row sub clickable" key={c.id} onClick={() => setOpenId(c.id)}>
              <span className="avatar">{c.photo ? <img src={c.photo} alt="" /> : c.name.charAt(0)}</span>
              <span className="grow"><ContactBadge c={c} /><br /><b>{c.name}</b><br /><span className="muted small">{c.grade} · {callStatusLabel[c.callStatus]}{c.callResult ? ` · ${callResultLabel[c.callResult]}` : ''}{c.callDate ? ` · arandı ${fmt(c.callDate, { day: 'numeric', month: 'short' })}` : ''}</span><br />{c.nextAction && <span className="muted small">⏭ {c.nextAction}</span>}</span>
              <span className="gap small">{overdue && <span className="pill bad">bugün</span>}<span className={`pill stage-${c.stage}`}>{stageLabel[c.stage]}</span></span>
            </button>
          );
        })}
        {!list.length && <p className="empty">Aday yok.</p>}
      </div>
    </>
  );
}
