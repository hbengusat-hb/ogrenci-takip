import { useState } from 'react';
import { useStore } from '../data/store';
import { uid } from '../data/seed';
import { today, addDays, fmt } from '../data/dates';
import { bookPace, paceLabel, unitOf } from '../data/logic';
import type { BookKind } from '../data/types';
import { Bar } from './ui';

export function BooksPanel({ studentId, canManage, canProgress }: { studentId: string; canManage: boolean; canProgress: boolean }) {
  const { db, update } = useStore();
  const st = db.students.find(s => s.id === studentId)!;
  const books = db.books.filter(b => b.studentId === studentId);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ kind: 'kaynak' as BookKind, title: '', subject: st.subjects[0] ?? '', total: '', dueDate: addDays(today(), 30) });
  const [edit, setEdit] = useState<Record<string, string>>({});

  const add = () => {
    if (!f.title.trim() || !(+f.total > 0)) return;
    update(d => ({ ...d, books: [...d.books, { id: uid(), studentId, kind: f.kind, title: f.title.trim(), subject: f.kind === 'kaynak' ? f.subject : undefined, total: +f.total, done: 0, startDate: today(), dueDate: f.dueDate, lastUpdate: today() }] }));
    setF({ ...f, title: '', total: '' }); setOpen(false);
  };
  const setDone = (id: string, v: number) => update(d => ({ ...d, books: d.books.map(b => b.id === id ? { ...b, done: Math.max(0, Math.min(b.total, v)), lastUpdate: today() } : b) }));
  const remove = (id: string) => update(d => ({ ...d, books: d.books.filter(b => b.id !== id) }));

  const group = (kind: BookKind, title: string) => {
    const list = books.filter(b => b.kind === kind);
    return (
      <div>
        <h4>{title}</h4>
        {!list.length && <p className="muted small">Kayıt yok.</p>}
        <div className="list">
          {list.map(b => {
            const p = bookPace(b); const u = unitOf(b);
            return (
              <div className="card" key={b.id}>
                <div className="row"><b>{b.title}</b><span className={`pill pace-${p.state}`}>{paceLabel[p.state]}{p.state === 'onde' || p.state === 'geride' ? ` (${p.diff > 0 ? '+' : ''}${p.diff} ${u})` : ''}</span></div>
                <div className="muted small">{b.subject ? `${b.subject} · ` : ''}{b.done}/{b.total} {u} · Teslim {fmt(b.dueDate)}{p.state !== 'bitti' && p.daysLeft > 0 ? ` · ${p.daysLeft} gün kaldı, günde ~${p.perDay} ${u}` : ''}</div>
                <Bar pct={p.pct} marker={(p.expected / b.total) * 100} tone={p.state === 'geride' ? 'bad' : 'good'} />
                <div className="muted tiny">Çizgi: bugün olması gereken yer ({p.expected} {u})</div>
                {(canProgress || canManage) && (
                  <div className="row">
                    <span className="gap">
                      <input className="score" type="number" placeholder={String(b.done)} value={edit[b.id] ?? ''} onChange={e => setEdit({ ...edit, [b.id]: e.target.value })} />
                      <button className="btn small" onClick={() => { if (edit[b.id]) { setDone(b.id, +edit[b.id]); setEdit({ ...edit, [b.id]: '' }); } }}>{u === 'sayfa' ? 'Sayfayı güncelle' : 'İlerlemeyi güncelle'}</button>
                    </span>
                    {canManage && <button className="link danger" onClick={() => remove(b.id)}>Sil</button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div>
      {group('kaynak', '📗 Kaynak kitaplar')}
      {group('okuma', '📖 Okuma kitapları')}
      {canManage && (open ? (
        <div className="card form">
          <b>Kitap ekle</b>
          <div className="seg"><button className={f.kind === 'kaynak' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'kaynak' })}>Kaynak kitap</button><button className={f.kind === 'okuma' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'okuma' })}>Okuma kitabı</button></div>
          <input placeholder="Kitap adı" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
          {f.kind === 'kaynak' && <select value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })}>{st.subjects.map(s => <option key={s}>{s}</option>)}</select>}
          <label>{f.kind === 'okuma' ? 'Toplam sayfa' : 'Toplam test / ünite'}<input type="number" value={f.total} onChange={e => setF({ ...f, total: e.target.value })} /></label>
          <label>Teslim tarihi<input type="date" value={f.dueDate} onChange={e => setF({ ...f, dueDate: e.target.value })} /></label>
          <div className="gap"><button className="btn" onClick={add}>Ekle</button><button className="btn ghost" onClick={() => setOpen(false)}>Vazgeç</button></div>
        </div>
      ) : <button className="btn ghost" onClick={() => setOpen(true)}>+ Kitap ekle</button>)}
    </div>
  );
}
