import { useState, type ReactNode } from 'react';
import { useStore } from '../data/store';
import type { Student } from '../data/types';
import { studentLink, parentLink, waLink } from '../data/logic';

export const Bar = ({ pct, tone = '' , marker }: { pct: number; tone?: string; marker?: number }) => (
  <div className={`bar ${tone}`}><div style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />{marker !== undefined && <i style={{ left: `${Math.min(100, marker)}%` }} />}</div>
);

export function StudentPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { db } = useStore();
  return (
    <select className="picker" value={value} onChange={e => onChange(e.target.value)}>
      {db.students.map(s => <option key={s.id} value={s.id}>{s.name} · {s.grade}</option>)}
    </select>
  );
}

export function useSelectedStudent(): [string, (id: string) => void] {
  const { db } = useStore();
  const [id, setId] = useState(() => sessionStorage.getItem('sel-student') ?? '');
  const valid = db.students.some(s => s.id === id) ? id : db.students[0]?.id ?? '';
  return [valid, v => { sessionStorage.setItem('sel-student', v); setId(v); }];
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return <button className="btn ghost small" onClick={async () => { try { await navigator.clipboard.writeText(text); } catch { prompt('Bağlantıyı kopyalayın:', text); } setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? '✓ Kopyalandı' : 'Kopyala'}</button>;
}

export function ShareLinks({ s, compact }: { s: Student; compact?: boolean }) {
  const sl = studentLink(s), pl = parentLink(s);
  const parentMsg = `Merhaba, ${s.name} için haftalık programı ve durumunu bu bağlantıdan görebilirsiniz (hesap açmanız gerekmez): ${pl}`;
  const studentMsg = `Merhaba ${s.name.split(' ')[0]}, haftalık programın burada. Bitirdiğin görevleri işaretlemeyi unutma: ${sl}`;
  return (
    <div className={`share ${compact ? 'compact' : ''}`}>
      <div className="share-row">
        <div><b>👪 Veli bağlantısı</b><div className="muted small">Hesap gerekmez · {s.parentPhone}</div></div>
        <div className="gap">
          <a className="btn small" href={waLink(s.parentPhone, parentMsg)} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn ghost small" href={`sms:${s.parentPhone.replace(/\s/g, '')}?body=${encodeURIComponent(parentMsg)}`}>SMS</a>
          <CopyBtn text={pl} />
          <a className="btn ghost small" href={`#/veli/${s.parentToken}`}>Önizle</a>
        </div>
      </div>
      <div className="share-row">
        <div><b>🎒 Öğrenci bağlantısı</b><div className="muted small">{s.canLogin ? 'Öğrenci görevlerini buradan işaretler' : 'Kapalı: öğrenci paneli bu öğrenci için açık değil'}</div></div>
        {s.canLogin && <div className="gap"><CopyBtn text={sl} /><a className="btn small" href={waLink(s.parentPhone, studentMsg)} target="_blank" rel="noreferrer">WhatsApp</a><a className="btn ghost small" href={`#/ogrenci/${s.studentToken}`}>Önizle</a></div>}
      </div>
    </div>
  );
}

export const Section = ({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) => (
  <section><div className="row section-head"><h3>{title}</h3>{right}</div>{children}</section>
);
