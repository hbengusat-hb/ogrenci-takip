import { useState } from 'react';
import { useStore } from '../data/store';
import { uid } from '../data/seed';
import { today, weekStart } from '../data/dates';
import { questionStats, weekQuestions } from '../data/logic';
import { WeekNav } from './WeekBoard';
import { studentsApi } from '../data/backend';
import { Bar } from './ui';

export function QuestionPanel({ studentId, canAdd, canEditGoals }: { studentId: string; canAdd: boolean; canEditGoals: boolean }) {
  const { db, update } = useStore();
  const st = db.students.find(s => s.id === studentId)!;
  const [ws, setWs] = useState(weekStart());
  const [f, setF] = useState({ date: today(), subject: st.subjects[0] ?? '', correct: '', wrong: '', blank: '' });
  const logs = weekQuestions(db, studentId, ws);
  const total = questionStats(logs);
  const goalTotal = st.subjects.reduce((a, s) => a + (st.weeklyGoals[s] ?? 0), 0);

  const add = () => {
    const c = +f.correct || 0, w = +f.wrong || 0, b = +f.blank || 0;
    if (c + w + b === 0) return;
    update(d => ({ ...d, questions: [...d.questions, { id: uid(), studentId, date: f.date, subject: f.subject, correct: c, wrong: w, blank: b }] }));
    setF({ ...f, correct: '', wrong: '', blank: '' });
  };
  const setGoal = (subject: string, v: string) => {
    const weeklyGoals = { ...st.weeklyGoals, [subject]: Math.max(0, +v || 0) };
    update(d => ({ ...d, students: d.students.map(s => s.id === studentId ? { ...s, weeklyGoals } : s) }));
    studentsApi.update(studentId, { weeklyGoals }).catch(() => { /* bir sonraki değişiklikte tekrar denenir */ });
  };

  return (
    <div>
      <WeekNav ws={ws} setWs={setWs} />
      <div className="stats">
        <div className="stat"><span className="big">{total.solved}</span><span>Çözülen soru</span></div>
        <div className="stat"><span className={`big ${total.accuracy >= 70 ? 'good' : total.accuracy >= 50 ? 'mid' : 'bad'}`}>%{total.accuracy}</span><span>Doğru oranı</span></div>
        <div className="stat"><span className="big">{goalTotal ? `%${Math.round((total.solved / goalTotal) * 100)}` : '—'}</span><span>Haftalık hedef</span></div>
      </div>
      <div className="card table">
        <div className="tr th"><span>Ders</span><span>Soru</span><span>D</span><span>Y</span><span>B</span><span>Başarı</span><span>Hedef</span></div>
        {st.subjects.map(sub => {
          const q = questionStats(logs.filter(l => l.subject === sub)); const goal = st.weeklyGoals[sub] ?? 0;
          return (
            <div className="tr" key={sub}>
              <span className="c-name"><b>{sub}</b></span><span className="c-n" data-l="soru">{q.solved}</span><span className="c-n good" data-l="D">{q.correct}</span><span className="c-n bad" data-l="Y">{q.wrong}</span><span className="c-n muted" data-l="B">{q.blank}</span>
              <span className="c-acc">{q.solved ? `%${q.accuracy}` : '—'}</span>
              <span className="goal">
                <span className="goal-top"><span className="m-only muted small">Hedef {q.solved}/</span>{canEditGoals ? <input className="score" type="number" inputMode="numeric" value={goal} onChange={e => setGoal(sub, e.target.value)} /> : <span>{goal}</span>}</span>
                <Bar pct={goal ? (q.solved / goal) * 100 : 0} tone={q.solved >= goal ? 'good' : ''} />
              </span>
            </div>
          );
        })}
      </div>
      {canAdd && (
        <div className="card form">
          <b>Soru girişi</b>
          <div className="qform">
            <input type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} />
            <select value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })}>{st.subjects.map(s => <option key={s}>{s}</option>)}</select>
            <input type="number" min={0} placeholder="Doğru" value={f.correct} onChange={e => setF({ ...f, correct: e.target.value })} />
            <input type="number" min={0} placeholder="Yanlış" value={f.wrong} onChange={e => setF({ ...f, wrong: e.target.value })} />
            <input type="number" min={0} placeholder="Boş" value={f.blank} onChange={e => setF({ ...f, blank: e.target.value })} />
            <button className="btn" onClick={add}>Ekle</button>
          </div>
        </div>
      )}
    </div>
  );
}
