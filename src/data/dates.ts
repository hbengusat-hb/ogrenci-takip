// Yerel saate göre YYYY-AA-GG (UTC kaymasını önler)
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
export const weekStart = (s = today()) => addDays(s, -((parse(s).getDay() + 6) % 7));
export const weekDays = (ws: string) => Array.from({ length: 7 }, (_, i) => addDays(ws, i));
export const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString('tr-TR', o);
export const weekLabel = (ws: string) => `${fmt(ws, { day: 'numeric', month: 'short' })} – ${fmt(addDays(ws, 6), { day: 'numeric', month: 'short' })}`;

// Dönemler (Türkiye takvimine göre yaklaşık; varsayım)
export function terms(ref = today()) {
  const y = parse(ref).getFullYear(); const m = parse(ref).getMonth() + 1;
  const sy = m >= 9 ? y : y - 1;
  return [
    { id: '1', label: `${sy}-${sy + 1} 1. Dönem`, start: `${sy}-09-01`, end: `${sy + 1}-01-31` },
    { id: '2', label: `${sy}-${sy + 1} 2. Dönem`, start: `${sy + 1}-02-01`, end: `${sy + 1}-06-30` },
  ];
}
