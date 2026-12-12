import { useState } from 'react';
import { useStore } from '../data/store';
import { terms, fmt, today } from '../data/dates';
import { questionStats, taskStatus, bookPace, paceLabel, unitOf } from '../data/logic';
import { Bar } from './ui';

export function TermReport({ studentId, teacherName, shareSlot }: { studentId: string; teacherName?: string; shareSlot?: React.ReactNode }) {
  const { db } = useStore();
  const st = db.students.find(s => s.id === studentId)!;
  const ts = terms();
  const [termId, setTermId] = useState(() => ts.find(t => t.start <= today() && today() <= t.end)?.id ?? '1');
  const term = ts.find(t => t.id === termId)!;
  const inTerm = (d: string) => d >= term.start && d <= term.end;
  const tasks = db.tasks.filter(t => t.studentId === studentId && inTerm(t.date));
  const due = tasks.filter(t => t.date <= today());
  const done = due.filter(t => t.done).length; const late = tasks.filter(t => taskStatus(t) === 'gecikti').length;
  const qs = db.questions.filter(q => q.studentId === studentId && inTerm(q.date));
  const q = questionStats(qs);
  const books = db.books.filter(b => b.studentId === studentId);

  return (
    <div className="report">
      <div className="row no-print">
        <select value={termId} onChange={e => setTermId(e.target.value)}>{ts.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        <button className="btn" onClick={() => window.print()}>⬇ PDF al</button>
      </div>
      {shareSlot && <div className="no-print">{shareSlot}</div>}
      <div className="card paper">
        <div className="row"><div><h2>Dönem Raporu</h2><div className="muted">{term.label} · {fmt(term.start)} – {fmt(term.end)}</div></div><div className="logo-sm">📘</div></div>
        <div className="kv"><span>Öğrenci</span><b>{st.name}</b><span>Kademe</span><b>{st.grade}</b>{teacherName && <><span>Öğretmen</span><b>{teacherName}</b></>}<span>Rapor tarihi</span><b>{fmt(today(), { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
        <h4>Program uyumu</h4>
        <div className="stats">
          <div className="stat"><span className="big">{due.length ? `%${Math.round((done / due.length) * 100)}` : '—'}</span><span>Tamamlama</span></div>
          <div className="stat"><span className="big good">{done}</span><span>Tamamlanan görev</span></div>
          <div className="stat"><span className="big bad">{late}</span><span>Geciken görev</span></div>
        </div>
        <h4>Soru çözümü</h4>
        <div className="table">
          <div className="tr th r5"><span>Ders</span><span>Soru</span><span>Doğru</span><span>Yanlış</span><span>Başarı</span></div>
          {st.subjects.map(sub => { const x = questionStats(qs.filter(l => l.subject === sub)); return (
            <div className="tr r5" key={sub}><span>{sub}</span><span>{x.solved}</span><span>{x.correct}</span><span>{x.wrong}</span><span>{x.solved ? `%${x.accuracy}` : '—'}</span></div>); })}
          <div className="tr r5 total"><span>Toplam</span><span>{q.solved}</span><span>{q.correct}</span><span>{q.wrong}</span><span>{q.solved ? `%${q.accuracy}` : '—'}</span></div>
        </div>
        <h4>Kaynak ve okuma</h4>
        {books.map(b => { const p = bookPace(b); return (
          <div key={b.id} className="book-line"><div className="row"><span>{b.kind === 'okuma' ? '📖' : '📗'} {b.title}</span><span className="small">{b.done}/{b.total} {unitOf(b)} · {paceLabel[p.state]}</span></div><Bar pct={p.pct} /></div>); })}
        {!books.length && <p className="muted small">Kayıt yok.</p>}
      </div>
    </div>
  );
}
