import type { Candidate, Db, Student } from './types';
import { today, addDays, weekStart } from './dates';

export const SUBJECTS = ['Matematik', 'Türkçe', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Edebiyat'];
export const GRADES = ['1. Sınıf', '2. Sınıf', '3. Sınıf', '4. Sınıf', '5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', '9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf (YKS)', 'Mezun'];
export const token = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8);
export const uid = () => Math.random().toString(36).slice(2, 10);

export function makeSeed(): Db {
  const t = today(); const ws = weekStart(); const lws = addDays(ws, -7);
  const passed = Math.max(0, Math.min(6, Math.round((new Date().getTime() - new Date(ws).getTime()) / 86400000)));
  const mk = (id: string, name: string, grade: string, subjects: string[], parentPhone: string, canLogin: boolean): Student => ({
    id, name, grade, subjects, parentPhone, canLogin, studentToken: `ogr-${id}`, parentToken: `veli-${id}`,
    weeklyGoals: Object.fromEntries(subjects.map(s => [s, s === 'Matematik' ? 200 : 100])), createdAt: addDays(t, -60),
  });
  const students = [
    mk('s1', 'Elif Yılmaz', '8. Sınıf (LGS)', ['Matematik', 'Türkçe', 'Fen Bilimleri'], '0532 111 22 33', true),
    mk('s2', 'Mehmet Kaya', '8. Sınıf (LGS)', ['Matematik', 'Fen Bilimleri'], '0533 222 33 44', false),
    mk('s3', 'Zeynep Demir', '12. Sınıf (YKS)', ['Matematik', 'Fizik', 'Kimya'], '0535 333 44 55', true),
    mk('s4', 'Ahmet Çelik', '7. Sınıf', ['Matematik', 'Türkçe'], '0542 444 55 66', false),
    mk('s5', 'Ayşe Şahin', '11. Sınıf', ['Matematik', 'Edebiyat'], '0544 555 66 77', true),
  ];

  const tasks: Db['tasks'] = []; const questions: Db['questions'] = [];
  const add = (sid: string, date: string, subject: string, text: string, done: boolean) => tasks.push({ id: uid(), studentId: sid, date, subject, text, done, doneAt: done ? date : undefined });
  // Geçen hafta: herkes düzenli
  for (const s of students) for (let i = 0; i < 6; i++) {
    const subj = s.subjects[i % s.subjects.length];
    add(s.id, addDays(lws, i), subj, `${subj} 30 soru`, !(s.id === 's4' && i > 3));
    questions.push({ id: uid(), studentId: s.id, date: addDays(lws, i), subject: subj, correct: 22 + (i % 4), wrong: 5, blank: 3 });
  }
  // Bu hafta
  const plan: Record<string, [string, string][]> = {
    s1: [['Matematik', 'Üslü sayılar 40 soru'], ['Türkçe', 'Paragraf 30 soru'], ['Fen Bilimleri', 'DNA konu tekrarı'], ['Matematik', 'Deneme sınavı'], ['Türkçe', 'Kitap 30 sayfa'], ['Fen Bilimleri', 'Test 5-6'], ['Matematik', 'Yanlışları tekrar']],
    s2: [['Matematik', 'Kareköklü sayılar 30 soru'], ['Fen Bilimleri', 'Basınç testi'], ['Matematik', 'Test 7'], ['Fen Bilimleri', 'Konu özeti'], ['Matematik', 'Deneme'], ['Fen Bilimleri', 'Test 8'], ['Matematik', 'Tekrar']],
    s3: [['Matematik', 'Türev 50 soru'], ['Fizik', 'Elektrik test'], ['Kimya', 'Mol hesapları'], ['Matematik', 'TYT deneme'], ['Fizik', 'Manyetizma'], ['Kimya', 'Test 4'], ['Matematik', 'İntegral giriş']],
    s4: [['Matematik', 'Oran orantı 20 soru'], ['Türkçe', 'Okuma 20 sayfa'], ['Matematik', 'Test 2'], ['Türkçe', 'Yazım kuralları'], ['Matematik', 'Test 3'], ['Türkçe', 'Paragraf'], ['Matematik', 'Tekrar']],
    s5: [['Matematik', 'Trigonometri 30 soru'], ['Edebiyat', 'Divan edebiyatı özet'], ['Matematik', 'Test 6'], ['Edebiyat', 'Şiir bilgisi'], ['Matematik', 'Deneme'], ['Edebiyat', 'Test 3'], ['Matematik', 'Tekrar']],
  };
  for (const s of students) plan[s.id].forEach(([subj, text], i) => {
    const date = addDays(ws, i);
    const done = date < t && (s.id === 's1' || s.id === 's3' || (s.id === 's5' && i === 0) || (s.id === 's4' && i === 0));
    add(s.id, date, subj, text, done);
    if (done) questions.push({ id: uid(), studentId: s.id, date, subject: subj, correct: s.id === 's3' ? 38 : 25, wrong: s.id === 's3' ? 8 : 9, blank: 3 });
  });
  void passed;

  const books: Db['books'] = [
    { id: uid(), studentId: 's1', kind: 'kaynak', title: 'LGS Matematik Soru Bankası', subject: 'Matematik', total: 60, done: 34, startDate: addDays(t, -40), dueDate: addDays(t, 30), lastUpdate: addDays(t, -1) },
    { id: uid(), studentId: 's1', kind: 'okuma', title: 'Küçük Prens', total: 120, done: 50, startDate: addDays(t, -10), dueDate: addDays(t, 4), lastUpdate: addDays(t, -2) },
    { id: uid(), studentId: 's2', kind: 'okuma', title: 'Şeker Portakalı', total: 180, done: 40, startDate: addDays(t, -20), dueDate: addDays(t, 5), lastUpdate: addDays(t, -9) },
    { id: uid(), studentId: 's2', kind: 'kaynak', title: 'Fen Bilimleri Yaprak Test', subject: 'Fen Bilimleri', total: 40, done: 10, startDate: addDays(t, -30), dueDate: addDays(t, 20), lastUpdate: addDays(t, -6) },
    { id: uid(), studentId: 's3', kind: 'kaynak', title: 'AYT Matematik Soru Bankası', subject: 'Matematik', total: 80, done: 52, startDate: addDays(t, -45), dueDate: addDays(t, 45), lastUpdate: t },
    { id: uid(), studentId: 's5', kind: 'okuma', title: 'Kürk Mantolu Madonna', total: 160, done: 150, startDate: addDays(t, -12), dueDate: addDays(t, 6), lastUpdate: addDays(t, -1) },
  ];
  const cand = (o: Partial<Candidate> & Pick<Candidate, 'name' | 'stage'>): Candidate => ({
    id: uid(), createdAt: addDays(t, -5), grade: '8. Sınıf (LGS)', school: '', subjects: ['Matematik'], goal: '', birthDate: '', gender: '', tcNo: '', photo: '', season: '2026-2027', branch: 'Merkez',
    parentName: '', parentPhone: '', email: '', preferredChannel: 'whatsapp', studentPhone: '', address: '', nextAction: '', nextActionDate: '', followUps: [], callStatus: 'aranmadi', callResult: '', callDate: '',
    pkg: '', startDate: '', fee: '', preRegDate: '', deposit: false, source: '', tags: [], notes: '', ...o,
  });
  const candidates = [
    cand({ name: 'Deniz Aydın', stage: 'yeni', grade: '8. Sınıf (LGS)', school: 'Atatürk Ortaokulu', subjects: ['Matematik', 'Fen Bilimleri'], goal: 'LGS’de fen lisesi', parentName: 'Murat Aydın', parentPhone: '0532 777 88 99', nextAction: 'İlk arama: tanışma ve seviye tespiti', nextActionDate: t, source: 'Instagram', tags: ['LGS'], createdAt: addDays(t, -1) }),
    cand({ name: 'Ece Koç', stage: 'gorusuldu', grade: '12. Sınıf (YKS)', school: 'Kadıköy Anadolu Lisesi', subjects: ['Matematik', 'Fizik'], goal: 'Mühendislik, ilk 20 bin', parentName: 'Sevgi Koç', parentPhone: '0533 888 99 00', email: 'sevgi.koc@example.com', nextAction: 'Paket teklifini gönder', nextActionDate: addDays(t, 1), source: 'Tavsiye (Zeynep Demir’in velisi)', tags: ['YKS', 'sıcak'], callStatus: 'geri-donus', callResult: 'dusunuyor', callDate: addDays(t, -9), createdAt: addDays(t, -12),
      followUps: [{ id: uid(), date: addDays(t, -9), channel: 'telefon', note: 'Veliyle 15 dk görüşüldü. Haftada 2 ders istiyorlar, fiyat sordular.', callStatus: 'ulasildi', result: 'dusunuyor' }] }),
    cand({ name: 'Kerem Arslan', stage: 'onkayit', grade: '7. Sınıf', subjects: ['Matematik', 'Türkçe'], parentName: 'Aylin Arslan', parentPhone: '0544 999 00 11', nextAction: 'Ocak başında ilk dersi planla', nextActionDate: addDays(t, 10), pkg: 'Haftada 2 ders + haftalık program', startDate: addDays(t, 20), fee: '6.000 ₺ / ay', preRegDate: addDays(t, -1), deposit: true, source: 'Google', tags: ['ara tatil sonrası'], callStatus: 'ulasildi', callResult: 'olumlu', callDate: addDays(t, -1),
      followUps: [{ id: uid(), date: addDays(t, -4), channel: 'yuzyuze', note: 'Deneme dersi yapıldı, memnun kaldılar.' }, { id: uid(), date: addDays(t, -1), channel: 'whatsapp', note: 'Ön kayıt formu ve kapora alındı.', callStatus: 'ulasildi', result: 'olumlu' }] }),
    cand({ name: 'Berk Yıldız', stage: 'gorusuldu', grade: '10. Sınıf', subjects: ['Matematik'], parentName: 'Gül Yıldız', parentPhone: '0555 123 45 67', callStatus: 'ulasilamadi', callResult: '', callDate: addDays(t, -16), createdAt: addDays(t, -20), nextAction: 'Tekrar ara', nextActionDate: addDays(t, -10), source: 'Broşür',
      followUps: [{ id: uid(), date: addDays(t, -16), channel: 'telefon', note: 'Açmadı, mesaj bırakıldı.', callStatus: 'ulasilamadi' }] }),
  ];
  return { students, tasks, questions, books, candidates };
}
