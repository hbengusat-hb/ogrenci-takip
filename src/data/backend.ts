// Sunucu bağlantısı. .env.production içinde VITE_SUPABASE_URL ve
// VITE_SUPABASE_ANON_KEY varsa gerçek mod, yoksa demo mod (veriler tarayıcıda).
import { createClient } from '@supabase/supabase-js';
import type { Student } from './types';
import { token, uid } from './seed';
import { today } from './dates';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const sb = URL && KEY ? createClient(URL, KEY, { auth: { persistSession: true, storageKey: 'ogrenci-takip-auth', detectSessionInUrl: true, flowType: 'implicit' } }) : null;
export const isLive = !!sb;

export type StudentInput = Pick<Student, 'name' | 'grade' | 'subjects' | 'parentPhone' | 'canLogin'> & { weeklyGoals?: Record<string, number> };

interface Row { id: string; name: string; grade: string; subjects: string[]; parent_phone: string; can_login: boolean; student_token: string; parent_token: string; weekly_goals: Record<string, number>; created_at: string }
const fromRow = (r: Row): Student => ({ id: r.id, name: r.name, grade: r.grade, subjects: r.subjects, parentPhone: r.parent_phone, canLogin: r.can_login, studentToken: r.student_token, parentToken: r.parent_token, weeklyGoals: r.weekly_goals ?? {}, createdAt: r.created_at.slice(0, 10) });
const toRow = (s: Partial<Student>) => {
  const r: Record<string, unknown> = {};
  if (s.name !== undefined) r.name = s.name; if (s.grade !== undefined) r.grade = s.grade; if (s.subjects !== undefined) r.subjects = s.subjects;
  if (s.parentPhone !== undefined) r.parent_phone = s.parentPhone; if (s.canLogin !== undefined) r.can_login = s.canLogin; if (s.weeklyGoals !== undefined) r.weekly_goals = s.weeklyGoals;
  return r;
};
const goalsFor = (subjects: string[], prev: Record<string, number> = {}) => Object.fromEntries(subjects.map(x => [x, prev[x] ?? 100]));

export const studentsApi = {
  async list(): Promise<Student[] | null> {
    if (!sb) return null;
    const { data, error } = await sb.from('students').select('*').order('created_at');
    if (error) throw new Error(error.message);
    return (data as Row[]).map(fromRow);
  },
  async create(v: StudentInput): Promise<Student> {
    const weeklyGoals = v.weeklyGoals ?? goalsFor(v.subjects);
    if (!sb) return { ...v, weeklyGoals, id: uid(), studentToken: token(), parentToken: token(), createdAt: today() };
    const { data, error } = await sb.from('students').insert(toRow({ ...v, weeklyGoals })).select().single();
    if (error) throw new Error(error.message);
    return fromRow(data as Row);
  },
  async update(id: string, patch: Partial<Student>): Promise<void> {
    if (!sb) return;
    const { error } = await sb.from('students').update(toRow(patch)).eq('id', id);
    if (error) throw new Error(error.message);
  },
  goalsFor,
};
