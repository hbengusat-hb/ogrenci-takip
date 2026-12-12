import { useState } from 'react';
import { useStore } from '../data/store';
import { uid } from '../data/seed';
import { weekStart, weekDays, addDays, DAY_NAMES, fmt, weekLabel, today } from '../data/dates';
import { taskStatus, statusLabel, weekTaskStats } from '../data/logic';
import { Bar } from './ui';

type Mode = 'teacher' | 'student' | 'view';

export function WeekNav({ ws, setWs }: { ws: string; setWs: (s: string) => void }) {
  return (
    <div className="weeknav">
      <button className="btn ghost small" onClick={() => setWs(addDays(ws, -7))}>‹</button>
      <div><b>{weekLabel(ws)}</b>{ws === weekStart() && <span className="pill">Bu hafta</span>}</div>
      <button className="btn ghost small" onClick={() => setWs(addDays(ws, 7))}>›</button>
    </div>
  );
}

export function WeekBoard({ studentId, mode }: { studentId: string; mode: Mode }) {
  const { db, update } = useStore();
  const st = db.students.find(s => s.id === studentId)!;
  const [ws, setWs] = useState(weekStart());
  const [adding, setAdding] = useState<string | null>(null);
  const [form, setForm] = useState({ subject: st.subjects[0] ?? '', text: '' });
  const [msg, setMsg] = useState('');
  const stats = weekTaskStats(db, studentId, ws);
  const days = weekDays(ws);
  const tasksOn = (d: string) => db.tasks.filter(t => t.studentId === studentId && t.date === d);

  const toggle = (id: string) => update(d => ({ ...d, tasks: d.tasks.map(t => t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? today() : undefined } : t) }));
  const remove = (id: string) => update(d => ({ ...d, tasks: d.tasks.filter(t => t.id !== id) }));
  const add = (date: string) => {
    if (!form.text.trim()) return;
    update(d => ({ ...d, tasks: [...d.tasks, { id: uid(), studentId, date, subject: form.subject, text: form.text.trim(), done: false }] }));
    setForm({ ...form, text: '' });
  };
  const copyLastWeek = () => {
    const prev = db.tasks.filter(t => t.studentId === studentId && t.date >= addDays(ws, -7) && t.date < ws);
    if (!prev.length) { setMsg('Geçen hafta kopyalanacak görev yok.'); return; }
    update(d => ({ ...d, tasks: [...d.tasks, ...prev.map(t => ({ ...t, id: uid(), date: addDays(t.date, 7), done: false, doneAt: undefined }))] }));
    setMsg(`Geçen haftadan ${prev.length} görev kopyalandı.`); setTimeout(() => setMsg(''), 2500);
  };

  return (
    <div>
      <WeekNav ws={ws} setWs={setWs} />
      <div className="stats">
        <div className="stat"><span className="big good">{stats.done}</span><span>Tamamlandı</span></div>
        <div className="stat"><span className="big bad">{stats.late}</span><span>Gecikti</span></div>
        <div className="stat"><span className="big">{stats.waiting}</span><span>Bekliyor</span></div>
        <div className="stat"><span className="big">{stats.rate === null ? '—' : `%${stats.rate}`}</span><span>Günü gelenlerde</span></div>
      </div>
      {mode === 'teacher' && <div className="row"><button className="btn ghost small" onClick={copyLastWeek}>⧉ Geçen haftayı bu haftaya kopyala</button>{msg && <span className="muted small">{msg}</span>}</div>}
      <div className="days">
        {days.map((d, i) => {
          const ts = tasksOn(d);
          return (
            <div className={`day card ${d === today() ? 'is-today' : ''}`} key={d}>
              <div className="row"><b>{DAY_NAMES[i]}</b><span className="muted small">{fmt(d, { day: 'numeric', month: 'short' })}</span></div>
              {ts.map(t => {
                const s = taskStatus(t);
                return (
                  <div className={`task st-${s}`} key={t.id}>
                    {mode === 'student'
                      ? <label className="check"><input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} /><span><small>{t.subject}</small>{t.text}</span></label>
                      : <span className="check"><span className="box">{t.done ? '✓' : ''}</span><span><small>{t.subject}</small>{t.text}</span></span>}
                    <span className={`pill st-${s}`}>{statusLabel[s]}</span>
                    {mode === 'teacher' && <button className="x" title="Sil" onClick={() => remove(t.id)}>×</button>}
                  </div>
                );
              })}
              {!ts.length && <div className="muted small">Görev yok</div>}
              {mode === 'teacher' && (adding === d ? (
                <div className="add">
                  <select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>{st.subjects.map(s => <option key={s}>{s}</option>)}<option>Genel</option></select>
                  <input autoFocus placeholder="Görev, ör. 40 soru üslü sayılar" value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} onKeyDown={e => e.key === 'Enter' && add(d)} />
                  <div className="gap"><button className="btn small" onClick={() => add(d)}>Ekle</button><button className="btn ghost small" onClick={() => setAdding(null)}>Kapat</button></div>
                </div>
              ) : <button className="link" onClick={() => setAdding(d)}>+ görev ekle</button>)}
            </div>
          );
        })}
      </div>
      {stats.total > 0 && <Bar pct={(stats.done / stats.total) * 100} tone="good" />}
    </div>
  );
}
