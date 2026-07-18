-- LearniX follow-up migration
-- Safe to run more than once in the Supabase SQL Editor.

begin;

-- Store the tutor directly on each review. This lets the public tutor directory
-- calculate ratings without exposing completed lesson records.
alter table public.reviews
  add column if not exists tutor_id bigint references public.tutor_profiles(id) on delete cascade;

update public.reviews as review
set tutor_id = lesson.tutor_id
from public.lessons as lesson
where lesson.id = review.lesson_id
  and review.tutor_id is null;

create or replace function public.set_review_tutor_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select lesson.tutor_id
  into new.tutor_id
  from public.lessons as lesson
  where lesson.id = new.lesson_id;

  if new.tutor_id is null then
    raise exception 'Lesson not found';
  end if;

  return new;
end;
$$;

drop trigger if exists reviews_set_tutor_id on public.reviews;
create trigger reviews_set_tutor_id
before insert or update of lesson_id on public.reviews
for each row
execute function public.set_review_tutor_id();

alter table public.reviews
  alter column tutor_id set not null;

create index if not exists reviews_tutor_id_idx
  on public.reviews (tutor_id);

-- Public pages need only the number of occupied places, never student data.
create or replace function public.get_lesson_enrollment_counts()
returns table (lesson_id bigint, enrollment_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select enrollment.lesson_id, count(*)::bigint
  from public.enrollments as enrollment
  group by enrollment.lesson_id;
$$;

revoke all on function public.get_lesson_enrollment_counts() from public;
grant execute on function public.get_lesson_enrollment_counts() to anon, authenticated;

-- Reset the policies on these two connected tables. Older versions used
-- cross-table subqueries in policies, which can leave a recursive policy in
-- place even after a newer permissive policy is added.
alter table public.lessons enable row level security;
alter table public.lesson_requests enable row level security;

grant select on public.lessons to anon;
grant select, insert, update, delete on public.lessons to authenticated;
grant select, insert, update on public.lesson_requests to authenticated;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.current_user_owns_tutor(target_tutor_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tutor_profiles as tutor
    where tutor.id = target_tutor_id
      and tutor.user_id = (select auth.uid())
  );
$$;

create or replace function private.current_user_owns_lesson(target_lesson_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lessons as lesson
    join public.tutor_profiles as tutor on tutor.id = lesson.tutor_id
    where lesson.id = target_lesson_id
      and tutor.user_id = (select auth.uid())
  );
$$;

create or replace function private.student_requested_lesson(target_lesson_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lesson_requests as request
    where request.lesson_id = target_lesson_id
      and request.student_id = (select auth.uid())
  );
$$;

revoke all on function private.current_user_owns_tutor(bigint) from public;
revoke all on function private.current_user_owns_lesson(bigint) from public;
revoke all on function private.student_requested_lesson(bigint) from public;
grant execute on function private.current_user_owns_tutor(bigint) to authenticated;
grant execute on function private.current_user_owns_lesson(bigint) to authenticated;
grant execute on function private.student_requested_lesson(bigint) to authenticated;

-- Remove every old policy on only these two application tables. Recreating a
-- known policy set is necessary because old policies may have different names.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('lessons', 'lesson_requests')
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end;
$$;

-- Lesson policies. Cross-table checks call security-definer helpers so RLS is
-- not evaluated recursively.
create policy "Public reads scheduled lessons"
on public.lessons
for select
to anon, authenticated
using (status = 'scheduled');

create policy "Tutors read own lessons"
on public.lessons
for select
to authenticated
using ((select private.current_user_owns_lesson(lessons.id)));

create policy "Students read requested lessons"
on public.lessons
for select
to authenticated
using ((select private.student_requested_lesson(lessons.id)));

create policy "Tutors create own lessons"
on public.lessons
for insert
to authenticated
with check ((select private.current_user_owns_tutor(lessons.tutor_id)));

create policy "Tutors update own lessons"
on public.lessons
for update
to authenticated
using ((select private.current_user_owns_lesson(lessons.id)))
with check ((select private.current_user_owns_tutor(lessons.tutor_id)));

create policy "Tutors delete own lessons"
on public.lessons
for delete
to authenticated
using ((select private.current_user_owns_lesson(lessons.id)));

-- Lesson-request policies contain no direct cross-table subqueries.
create policy "Students read own lesson requests"
on public.lesson_requests
for select
to authenticated
using (student_id = (select auth.uid()));

create policy "Tutors read requests for own lessons"
on public.lesson_requests
for select
to authenticated
using ((select private.current_user_owns_lesson(lesson_requests.lesson_id)));

create policy "Students create own lesson requests"
on public.lesson_requests
for insert
to authenticated
with check (
  student_id = (select auth.uid())
  and status = 'pending'
);

create policy "Tutors update requests for own lessons"
on public.lesson_requests
for update
to authenticated
using ((select private.current_user_owns_lesson(lesson_requests.lesson_id)))
with check ((select private.current_user_owns_lesson(lesson_requests.lesson_id)));

commit;

notify pgrst, 'reload schema';
