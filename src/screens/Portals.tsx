import { useState } from 'react';
import { useStore } from '../data/store';
import { WeekBoard } from './WeekBoard';
import { QuestionPanel } from './Questions';
import { BooksPanel } from './Books';
import { TermReport } from './Report';
import { attentionQueue, weekTaskStats, questionStats, weekQuestions } from '../data/logic';
import { weekStart } from '../data/dates';

function NotFound({ text }: { text: string }) {
  return <div className="login"><div className="logo">🔗</div><h1>Bağlantı geçersiz</h1><p className="muted">{text}</p></div>;
}

export function StudentPortal({ token }: { token: string }) {
  const { db } = useStore();
  const st = db.students.find(s => s.studentToken === token);
  const [tab, setTab] = useState<'program' | 'soru' | 'kitap'>('program');
  if (!st) return <NotFound text="Bu öğrenci bağlantısı bulunamadı." />;
  if (!st.canLogin) return <NotFound text="Öğretmenin bu öğrenci için paneli henüz açmadı." />;
  return (
    <div className="portal">
      <header><div><small>Öğrenci paneli</small><b>Merhaba {st.name.split(' ')[0]} 👋</b></div></header>
      <main>
        <div className="tabs">{([['program', 'Programım'], ['soru', 'Sorularım'], ['kitap', 'Kitaplarım']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'program' && <WeekBoard studentId={st.id} mode="student" />}
        {tab === 'soru' && <QuestionPanel studentId={st.id} canAdd canEditGoals={false} />}
        {tab === 'kitap' && <BooksPanel studentId={st.id} canManage={false} canProgress />}
      </main>
    </div>
  );
}

export function ParentPortal({ token }: { token: string }) {
  const { db } = useStore();
  const st = db.students.find(s => s.parentToken === token);
  const [tab, setTab] = useState<'ozet' | 'program' | 'soru' | 'kitap' | 'rapor'>('ozet');
  if (!st) return <NotFound text="Bu veli bağlantısı bulunamadı. Öğretmeninizden yeni bağlantı isteyin." />;
  const ws = weekStart(); const t = weekTaskStats(db, st.id, ws); const q = questionStats(weekQuestions(db, st.id, ws));
  const flags = attentionQueue(db).filter(f => f.student.id === st.id);
  return (
    <div className="portal">
      <header><div><small>Veli görünümü · hesap gerekmez</small><b>{st.name}</b></div></header>
      <main>
        <div className="tabs">{([['ozet', 'Özet'], ['program', 'Program'], ['soru', 'Sorular'], ['kitap', 'Kitaplar'], ['rapor', 'Dönem Raporu']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'ozet' && <>
          <div className="card hero"><div className="muted">{st.grade}</div><h2>Bu hafta</h2></div>
          <div className="stats">
            <div className="stat"><span className="big good">{t.done}</span><span>Tamamlanan görev</span></div>
            <div className="stat"><span className="big bad">{t.late}</span><span>Geciken</span></div>
            <div className="stat"><span className="big">{q.solved}</span><span>Çözülen soru</span></div>
            <div className="stat"><span className="big">%{q.accuracy}</span><span>Doğru oranı</span></div>
          </div>
          {flags.length > 0 ? <div className="card"><b>Dikkat edilmesi gerekenler</b>{flags.map((f, i) => <div key={i} className="flag">{f.detail}</div>)}</div> : <div className="card">👍 Bu hafta yolunda gidiyor.</div>}
        </>}
        {tab === 'program' && <WeekBoard studentId={st.id} mode="view" />}
        {tab === 'soru' && <QuestionPanel studentId={st.id} canAdd={false} canEditGoals={false} />}
        {tab === 'kitap' && <BooksPanel studentId={st.id} canManage={false} canProgress={false} />}
        {tab === 'rapor' && <TermReport studentId={st.id} />}
      </main>
    </div>
  );
}
