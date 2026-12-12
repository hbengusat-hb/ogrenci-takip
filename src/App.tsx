import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './data/store';
import type { Teacher } from './data/types';
import { loadSession, onSignedIn, logout as doLogout, pendingProfileEmail, trialDaysLeft, expireTrialForDemo, TRIAL_DAYS } from './data/auth';
import { isLive, studentsApi } from './data/backend';
import { attentionQueue } from './data/logic';
import { Auth, TrialEnded, SetPasswordBanner } from './screens/Auth';
import { Dashboard } from './screens/Dashboard';
import { Students } from './screens/Students';
import { Candidates } from './screens/Candidates';
import { WeekBoard } from './screens/WeekBoard';
import { QuestionPanel } from './screens/Questions';
import { BooksPanel } from './screens/Books';
import { StudentPortal, ParentPortal } from './screens/Portals';
import { StudentPicker, useSelectedStudent, ShareLinks } from './screens/ui';

type Tab = 'panel' | 'ogrenciler' | 'adaylar' | 'program' | 'soru' | 'kitap';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'panel', label: 'Panel', icon: '🏠' }, { id: 'ogrenciler', label: 'Öğrenciler', icon: '👥' }, { id: 'adaylar', label: 'Adaylar', icon: '🌱' },
  { id: 'program', label: 'Program', icon: '🗓️' }, { id: 'soru', label: 'Sorular', icon: '✍️' }, { id: 'kitap', label: 'Kitaplar', icon: '📚' },
];

function TeacherApp({ teacher, onLogout, onRefresh }: { teacher: Teacher; onLogout: () => void; onRefresh: () => void }) {
  const { db, reset, update } = useStore();
  const [tab, setTab] = useState<Tab>('panel');
  const [syncErr, setSyncErr] = useState('');
  const [pwDone, setPwDone] = useState(false);
  useEffect(() => { // gerçek modda öğrencileri sunucudan al
    studentsApi.list().then(list => { if (list) update(d => ({ ...d, students: list })); }).catch(e => setSyncErr(String(e.message ?? e)));
  }, [teacher.id]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [candId, setCandId] = useState<string | null>(null);
  const [sel, setSel] = useSelectedStudent();
  const flagged = new Set(attentionQueue(db).map(f => f.student.id)).size;
  const st = db.students.find(s => s.id === sel);
  const openStudent = (id: string) => { setOpenId(id); setTab('ogrenciler'); };
  const titles: Record<Tab, string> = { panel: 'Gösterge Paneli', ogrenciler: 'Öğrenci Yönetimi', adaylar: 'Adaylar', program: 'Haftalık Program', soru: 'Soru Takibi', kitap: 'Kaynak ve Okuma Takibi' };
  return (
    <div className="app">
      <header>
        <div><small>{teacher.email}</small><b>{teacher.name}</b></div>
        <button className="btn ghost small" onClick={onLogout}>Çıkış</button>
      </header>
      <div className="trial">🎁 Ücretsiz deneme: <b>{trialDaysLeft(teacher)} gün</b> kaldı ({TRIAL_DAYS} günden) · kart gerekmez
        {!isLive && <button className="link" onClick={() => { expireTrialForDemo(teacher.email); onRefresh(); }}>bitişi dene</button>}</div>
      {syncErr && <div className="trial" style={{ background: '#fde8dc' }}>⚠️ Sunucuya bağlanılamadı: {syncErr}</div>}
      <main>
        {isLive && !pwDone && (!teacher.hasPassword || localStorage.getItem('ot-link-sent')) && <SetPasswordBanner reset={teacher.hasPassword} onDone={() => setPwDone(true)} />}
        <h1>{titles[tab]}</h1>
        {tab === 'panel' && <Dashboard openStudent={openStudent} />}
        {tab === 'adaylar' && <Candidates openId={candId} setOpenId={setCandId} openStudent={openStudent} />}
        {tab === 'ogrenciler' && <Students openId={openId} setOpenId={setOpenId} teacherName={teacher.name} />}
        {(tab === 'program' || tab === 'soru' || tab === 'kitap') && (db.students.length === 0
          ? <p className="empty">Önce Öğrenciler sekmesinden öğrenci ekleyin.</p>
          : <>
            <StudentPicker value={sel} onChange={setSel} />
            {tab === 'program' && <><WeekBoard key={sel} studentId={sel} mode="teacher" />{st && <><h3>Bağlantıyı gönder</h3><ShareLinks s={st} /></>}</>}
            {tab === 'soru' && <QuestionPanel key={sel} studentId={sel} canAdd canEditGoals />}
            {tab === 'kitap' && <BooksPanel key={sel} studentId={sel} canManage canProgress />}
          </>)}
        {!isLive && <p className="footnote">Demo verisi · <button className="link" onClick={reset}>sıfırla</button></p>}
      </main>
      <nav>
        {TABS.map(t => (
          <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => { setTab(t.id); if (t.id === 'ogrenciler') setOpenId(null); if (t.id === 'adaylar') setCandId(null); }}>
            <span className="icon">{t.icon}{t.id === 'panel' && flagged > 0 && <i className="dot">{flagged}</i>}</span>{t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => { setH(location.hash); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return h;
}

function Root() {
  const hash = useHash();
  const [state, setState] = useState<{ loading: boolean; teacher?: Teacher; profileEmail?: string; error?: string }>({ loading: true });
  const refresh = async () => {
    const t = await loadSession();
    setState({ loading: false, teacher: t, profileEmail: t ? undefined : await pendingProfileEmail() });
  };
  const safeRefresh = () => refresh().catch(e => setState({ loading: false, error: e instanceof Error ? e.message : String(e) }));
  useEffect(() => { safeRefresh(); return onSignedIn(() => { safeRefresh(); }); }, []);
  const m = hash.match(/^#\/(ogrenci|veli)\/([\w-]+)/);
  if (m) return <>
    <a className="back-to-teacher no-print" href="#/">← Öğretmen ekranına dön (önizleme)</a>
    {m[1] === 'ogrenci' ? <StudentPortal token={m[2]} /> : <ParentPortal token={m[2]} />}
  </>;
  if (state.loading) return <div className="login"><div className="logo">📘</div><p className="muted">Yükleniyor…</p></div>;
  const logout = async () => { await doLogout(); setState({ loading: false }); };
  if (state.error) return <div className="login"><div className="logo">⚠️</div><h1>Giriş tamamlanamadı</h1><p className="error">{state.error}</p>
    <div className="card form"><button className="btn wide" onClick={() => { setState({ loading: true }); safeRefresh(); }}>Tekrar dene</button><button className="btn ghost wide" onClick={logout}>Çıkış yap</button></div></div>;
  const { teacher } = state;
  if (!teacher) return <Auth profileEmail={state.profileEmail} onDone={t => setState({ loading: false, teacher: t })} />;
  if (trialDaysLeft(teacher) <= 0) return <TrialEnded onLogout={logout} />;
  return <TeacherApp key={teacher.id} teacher={teacher} onLogout={logout} onRefresh={refresh} />;
}

export default function App() { return <StoreProvider><Root /></StoreProvider>; }
