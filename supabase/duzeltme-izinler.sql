-- İzin düzeltmesi: "permission denied for table teachers" hatası için.
-- Supabase > SQL Editor > New query: yapıştırıp RUN. Tekrar çalıştırmak güvenlidir.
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
