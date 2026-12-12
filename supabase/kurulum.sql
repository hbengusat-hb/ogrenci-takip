-- Öğrenci Takip: Supabase kurulumu
-- Supabase > SQL Editor > New query: hepsini yapıştırıp RUN'a basın. Tekrar çalıştırmak güvenlidir.

-- Öğretmen profili (deneme süresi sunucuda başlar, tarayıcı temizlense de sıfırlanmaz)
create table if not exists public.teachers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  trial_start timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Öğrenciler (her öğretmen yalnızca kendi öğrencilerini görür)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  grade text not null,
  subjects text[] not null default '{}',
  parent_phone text not null,
  can_login boolean not null default false,
  student_token text not null unique default encode(gen_random_bytes(9), 'hex'),
  parent_token text not null unique default encode(gen_random_bytes(9), 'hex'),
  weekly_goals jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists students_teacher_idx on public.students(teacher_id);

alter table public.teachers enable row level security;
alter table public.students enable row level security;

drop policy if exists "kendi profili" on public.teachers;
create policy "kendi profili" on public.teachers for all
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "kendi ogrencileri" on public.students;
create policy "kendi ogrencileri" on public.students for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

grant usage on schema public to authenticated;

-- Öğretmen profili: okuyabilir, oluşturabilir, yalnızca adını değiştirebilir.
-- Deneme başlangıcı (trial_start) sunucu tarafından atanır, öğretmen değiştiremez.
revoke all on public.teachers from anon, authenticated;
grant select on public.teachers to authenticated;
grant insert (id, email, name) on public.teachers to authenticated;
grant update (name) on public.teachers to authenticated;

-- Öğrenciler: kendi öğrencileri üzerinde tam yetki (satır kuralları RLS ile).
revoke all on public.students from anon;
grant select, insert, update, delete on public.students to authenticated;

