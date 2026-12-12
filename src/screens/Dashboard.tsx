import { useStore } from '../data/store';
import { attentionQueue, reasonInfo, weekTaskStats, questionStats, weekQuestions, type Reason } from '../data/logic';
import { weekStart, fmt, today } from '../data/dates';

export function Dashboard({ openStudent }: { openStudent: (id: string) => void }) {
  const { db } = useStore();
  const flags = attentionQueue(db);
  const reasons = (Object.keys(reasonInfo) as Reason[]).filter(r => flags.some(f => f.reason === r));
  const flagged = new Set(flags.map(f => f.student.id));
  const ws = weekStart();
  return (
    <>
      <p className="muted">{fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' })} · {db.students.length} öğrenci</p>
      <div className="card hero attention">
        <div className="row"><h2>🔔 Dikkat Kuyruğu</h2><span className="pill bad">{flagged.size} öğrenci</span></div>
        <div className="muted small">Bugün ilgilenmeniz gereken öğrenciler, sebebine göre.</div>
      </div>
      {!reasons.length && <div className="card"><b>🎉 Bugün herkes yolunda.</b></div>}
      {reasons.map(r => (
        <div className="card queue" key={r}>
          <div className="row"><b>{reasonInfo[r].icon} {reasonInfo[r].title}</b><span className="pill">{flags.filter(f => f.reason === r).length}</span></div>
          <div className="muted tiny">{reasonInfo[r].hint}</div>
          {flags.filter(f => f.reason === r).map((f, i) => (
            <button className="row sub clickable" key={i} onClick={() => openStudent(f.student.id)}>
              <span><b>{f.student.name}</b><br /><span className="muted small">{f.detail}</span></span><span className="muted">›</span>
            </button>
          ))}
        </div>
      ))}
      <h3>Bu hafta herkes</h3>
      <div className="card">
        {db.students.map(s => {
          const t = weekTaskStats(db, s.id, ws); const q = questionStats(weekQuestions(db, s.id, ws));
          return (
            <button className="row sub clickable" key={s.id} onClick={() => openStudent(s.id)}>
              <span>{flagged.has(s.id) && '🔔 '}<b>{s.name}</b><br /><span className="muted small">{s.grade}</span></span>
              <span className="gap small"><span className="pill good">{t.done}✓</span>{t.late > 0 && <span className="pill bad">{t.late} gecikti</span>}<span className="pill">{q.solved} soru</span></span>
            </button>
          );
        })}
      </div>
    </>
  );
}
