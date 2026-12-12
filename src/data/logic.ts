import type { Book, Db, PlanTask, QuestionLog, Student } from './types';
import { today, weekStart, addDays, daysBetween } from './dates';

// ---- Görev durumu: günü gelmemiş görev eksik sayılmaz ----
export type TaskStatus = 'tamamlandi' | 'gecikti' | 'bekliyor';
export const taskStatus = (t: PlanTask, ref = today()): TaskStatus => t.done ? 'tamamlandi' : t.date < ref ? 'gecikti' : 'bekliyor';
export const statusLabel: Record<TaskStatus, string> = { tamamlandi: 'Tamamlandı', gecikti: 'Gecikti', bekliyor: 'Bekliyor' };

export function weekTaskStats(db: Db, sid: string, ws: string) {
  const ts = db.tasks.filter(t => t.studentId === sid && t.date >= ws && t.date <= addDays(ws, 6));
  const by = (s: TaskStatus) => ts.filter(t => taskStatus(t) === s).length;
  const due = ts.filter(t => t.date <= today()).length; // yalnızca günü gelenler
  const done = by('tamamlandi');
  return { total: ts.length, done, late: by('gecikti'), waiting: by('bekliyor'), rate: due ? Math.round((ts.filter(t => t.date <= today() && t.done).length / due) * 100) : null };
}

// ---- Soru takibi ----
export function questionStats(logs: QuestionLog[]) {
  const c = logs.reduce((a, l) => a + l.correct, 0), w = logs.reduce((a, l) => a + l.wrong, 0), b = logs.reduce((a, l) => a + l.blank, 0);
  const solved = c + w + b;
  return { solved, correct: c, wrong: w, blank: b, accuracy: solved ? Math.round((c / solved) * 100) : 0, net: +(c - w / 4).toFixed(1) };
}
export const weekQuestions = (db: Db, sid: string, ws: string) => db.questions.filter(q => q.studentId === sid && q.date >= ws && q.date <= addDays(ws, 6));

// ---- Kaynak / okuma: plana göre önde mi geride mi ----
export function bookPace(b: Book, ref = today()) {
  const span = Math.max(1, daysBetween(b.startDate, b.dueDate));
  const elapsed = Math.min(span, Math.max(0, daysBetween(b.startDate, ref)));
  const expected = Math.round((b.total * elapsed) / span);
  const diff = b.done - expected;
  const finished = b.done >= b.total;
  const daysLeft = daysBetween(ref, b.dueDate);
  const perDay = daysLeft > 0 ? Math.ceil((b.total - b.done) / daysLeft) : b.total - b.done;
  const tol = Math.max(1, Math.round(b.total * 0.05));
  const state: 'bitti' | 'onde' | 'planda' | 'geride' = finished ? 'bitti' : diff > tol ? 'onde' : diff < -tol ? 'geride' : 'planda';
  return { expected, diff, state, daysLeft, perDay, pct: Math.round((b.done / b.total) * 100) };
}
export const unitOf = (b: Book) => b.kind === 'okuma' ? 'sayfa' : 'test';
export const paceLabel = { bitti: 'Bitti', onde: 'Planın önünde', planda: 'Planda', geride: 'Planın gerisinde' };

// ---- Dikkat Kuyruğu ----
export const RULES = { idleDays: 3, overdueMin: 2, tempoDropRatio: 0.6, bookIdleDays: 5 }; // varsayım eşikler
export type Reason = 'calismiyor' | 'odev' | 'tempo' | 'kitap';
export const reasonInfo: Record<Reason, { title: string; icon: string; hint: string }> = {
  calismiyor: { title: 'Uzun süredir hiç çalışmayan', icon: '😴', hint: `${RULES.idleDays}+ gündür görev tamamlamadı` },
  odev: { title: 'Ödevi yığılan', icon: '📚', hint: `${RULES.overdueMin}+ gecikmiş görev` },
  tempo: { title: 'Temposu düşen', icon: '📉', hint: 'Bu hafta, geçen haftanın aynı dönemine göre belirgin az' },
  kitap: { title: 'Kitabı duran', icon: '📖', hint: `${RULES.bookIdleDays}+ gündür ilerleme yok` },
};
export interface Flag { student: Student; reason: Reason; detail: string }

export function attentionQueue(db: Db): Flag[] {
  const t = today(); const ws = weekStart(); const lws = addDays(ws, -7); const elapsed = daysBetween(ws, t);
  const out: Flag[] = [];
  for (const s of db.students) {
    const tasks = db.tasks.filter(x => x.studentId === s.id);
    const lastDone = tasks.filter(x => x.done).map(x => x.doneAt ?? x.date).sort().at(-1);
    const idle = lastDone ? daysBetween(lastDone, t) : 999;
    if (idle >= RULES.idleDays) out.push({ student: s, reason: 'calismiyor', detail: lastDone ? `${idle} gündür görev tamamlamadı` : 'Henüz hiç görev tamamlamadı' });

    const late = tasks.filter(x => taskStatus(x) === 'gecikti').length;
    if (late >= RULES.overdueMin) out.push({ student: s, reason: 'odev', detail: `${late} görev gecikmede` });

    const thisW = tasks.filter(x => x.done && x.date >= ws && x.date < t).length;
    const lastW = tasks.filter(x => x.done && x.date >= lws && x.date < addDays(lws, elapsed)).length;
    if (idle < RULES.idleDays && lastW >= 2 && thisW < lastW * RULES.tempoDropRatio)
      out.push({ student: s, reason: 'tempo', detail: `Bu hafta ${thisW}, geçen hafta aynı sürede ${lastW} görev` });

    for (const b of db.books.filter(x => x.studentId === s.id && x.done < x.total)) {
      const d = daysBetween(b.lastUpdate, t);
      if (d >= RULES.bookIdleDays) out.push({ student: s, reason: 'kitap', detail: `"${b.title}" ${d} gündür ilerlemedi (${b.done}/${b.total} ${unitOf(b)})` });
    }
  }
  return out;
}

// ---- Bağlantılar ----
export const baseUrl = () => location.href.split('#')[0];
export const studentLink = (s: Student) => `${baseUrl()}#/ogrenci/${s.studentToken}`;
export const parentLink = (s: Student) => `${baseUrl()}#/veli/${s.parentToken}`;
export const waLink = (phone: string, text: string) => {
  let p = phone.replace(/\D/g, ''); if (p.startsWith('0')) p = '9' + p; else if (p.length === 10) p = '90' + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
};
