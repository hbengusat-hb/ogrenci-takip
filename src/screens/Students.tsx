import { useState } from 'react';
import { useStore } from '../data/store';
import { GRADES, SUBJECTS } from '../data/seed';
import { studentsApi, type StudentInput } from '../data/backend';
import type { Student } from '../data/types';
import { attentionQueue, reasonInfo } from '../data/logic';
import { WeekBoard } from './WeekBoard';
import { QuestionPanel } from './Questions';
import { BooksPanel } from './Books';
import { TermReport } from './Report';
import { ShareLinks } from './ui';

function StudentForm({ initial, onSave, onCancel }: { initial?: Student; onSave: (s: StudentInput) => Promise<void>; onCancel: () => void }) {
  const [f, setF] = useState({ name: initial?.name ?? '', grade: initial?.grade ?? '8. Sınıf (LGS)', subjects: initial?.subjects ?? ['Matematik'], parentPhone: initial?.parentPhone ?? '', canLogin: initial?.canLogin ?? false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toggleSub = (s: string) => setF({ ...f, subjects: f.subjects.includes(s) ? f.subjects.filter(x => x !== s) : [...f.subjects, s] });
  const save = () => {
    if (!f.name.trim()) return setErr('Öğrencinin adını yazın.');
    if (!f.subjects.length) return setErr('En az bir ders seçin.');
    if (f.parentPhone.replace(/\D/g, '').length < 10) return setErr('Veli telefonunu 10-11 haneli yazın, ör. 0532 123 45 67.');
    setErr(''); setBusy(true);
    onSave({ ...f, name: f.name.trim() }).catch(e => setErr('Kaydedilemedi: ' + (e instanceof Error ? e.message : 'bağlantı hatası'))).finally(() => setBusy(false));
  };
  return (
    <div className="card form">
      <b>{initial ? 'Öğrenciyi düzenle' : '+ Öğrenci Kaydı'}</b>
      <label>Ad soyad<input autoFocus value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="ör. Elif Yılmaz" /></label>
      <label>Kademe<select value={f.grade} onChange={e => setF({ ...f, grade: e.target.value })}>{GRADES.map(g => <option key={g}>{g}</option>)}</select></label>
      <div><div className="label">Dersler</div><div className="chips">{SUBJECTS.map(s => <button key={s} className={`chip ${f.subjects.includes(s) ? 'on' : ''}`} onClick={() => toggleSub(s)}>{s}</button>)}</div></div>
      <label>Veli telefonu<input type="tel" value={f.parentPhone} onChange={e => setF({ ...f, parentPhone: e.target.value })} placeholder="0532 123 45 67" /></label>
      <label className="switch"><input type="checkbox" checked={f.canLogin} onChange={e => setF({ ...f, canLogin: e.target.checked })} /><span>Öğrenci kendi paneline girsin <span className="muted small">(isteğe bağlı: görevlerini kendisi işaretler, soru girer)</span></span></label>
      {err && <div className="error">{err}</div>}
      <div className="gap"><button className="btn" onClick={save} disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button><button className="btn ghost" onClick={onCancel}>Vazgeç</button></div>
    </div>
  );
}

type Tab = 'program' | 'soru' | 'kitap' | 'rapor' | 'baglanti';

export function StudentDetail({ id, onBack, teacherName }: { id: string; onBack: () => void; teacherName: string }) {
  const { db, update } = useStore();
  const st = db.students.find(s => s.id === id);
  const [tab, setTab] = useState<Tab>('program');
  const [editing, setEditing] = useState(false);
  if (!st) return null;
  const flags = attentionQueue(db).filter(f => f.student.id === id);
  return (
    <>
      <button className="btn ghost small" onClick={onBack}>← Öğrenciler</button>
      {editing ? <StudentForm initial={st} onCancel={() => setEditing(false)} onSave={async v => { const patch = { ...v, weeklyGoals: studentsApi.goalsFor(v.subjects, st.weeklyGoals) }; await studentsApi.update(id, patch); update(d => ({ ...d, students: d.students.map(s => s.id === id ? { ...s, ...patch } : s) })); setEditing(false); }} /> : (
        <div className="card hero">
          <div className="row"><div><h2>{st.name}</h2><div className="muted">{st.grade} · {st.subjects.join(', ')}</div><div className="muted small">Veli: {st.parentPhone} · Öğrenci paneli: {st.canLogin ? 'açık' : 'kapalı'}</div></div><button className="btn ghost small" onClick={() => setEditing(true)}>Düzenle</button></div>
          {flags.map((f, i) => <div key={i} className="flag">{reasonInfo[f.reason].icon} {f.detail}</div>)}
        </div>
      )}
      <div className="tabs">
        {([['program', 'Haftalık Program'], ['soru', 'Soru Takibi'], ['kitap', 'Kaynak & Okuma'], ['rapor', 'Dönem Raporu'], ['baglanti', 'Bağlantılar']] as [Tab, string][]).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'program' && <><WeekBoard studentId={id} mode="teacher" /><h3>Programı gönder</h3><ShareLinks s={st} /></>}
      {tab === 'soru' && <QuestionPanel studentId={id} canAdd canEditGoals />}
      {tab === 'kitap' && <BooksPanel studentId={id} canManage canProgress />}
      {tab === 'rapor' && <TermReport studentId={id} teacherName={teacherName} shareSlot={<div className="card"><b>Veliyle paylaş</b><div className="muted small">Veli bağlantısında rapor her zaman güncel olarak görünür.</div><ShareLinks s={st} compact /></div>} />}
      {tab === 'baglanti' && <ShareLinks s={st} />}
    </>
  );
}

export function Students({ openId, setOpenId, teacherName }: { openId: string | null; setOpenId: (id: string | null) => void; teacherName: string }) {
  const { db, update } = useStore();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  if (openId) return <StudentDetail id={openId} onBack={() => setOpenId(null)} teacherName={teacherName} />;
  const list = db.students.filter(s => s.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
  return (
    <>
      {adding ? <StudentForm onCancel={() => setAdding(false)} onSave={async v => {
        const s = await studentsApi.create(v);
        update(d => ({ ...d, students: [...d.students, s] }));
        setAdding(false); setOpenId(s.id);
      }} /> : <button className="btn wide" onClick={() => setAdding(true)}>+ Öğrenci Kaydı</button>}
      <input className="search" placeholder="Öğrenci ara…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="card">
        {list.map(s => (
          <button className="row sub clickable" key={s.id} onClick={() => setOpenId(s.id)}>
            <span><b>{s.name}</b><br /><span className="muted small">{s.grade} · {s.subjects.join(', ')}</span></span>
            <span className="gap small">{s.canLogin && <span className="pill">panel</span>}<span className="muted">›</span></span>
          </button>
        ))}
        {!list.length && <p className="empty">{db.students.length ? 'Öğrenci bulunamadı.' : 'Henüz öğrenci yok. İlk öğrencinizi “+ Öğrenci Kaydı” ile ekleyin.'}</p>}
      </div>
    </>
  );
}
