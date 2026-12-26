-- PKS-DL: lesson assignments and immutable learner attestations (not official grades).
-- Admin must explicitly configure each class; do not infer grade/track from the class name.
-- Keep migrations in staging until approved. No production data or credentials included.
begin;
create table if not exists public.curriculum_lessons (
  grade smallint not null check (grade in (10,11,12)),
  track text not null check (track in ('ICT','CS')),
  lesson_id text not null,
  primary key (grade,track,lesson_id)
);
-- Generated from the four source-verified PPCT maps (2026–2027).
insert into public.curriculum_lessons(grade,track,lesson_id) values
  (10,'ICT','ICT10_B01'),
  (10,'ICT','ICT10_B02'),
  (10,'ICT','ICT10_B07'),
  (10,'ICT','ICT10_B08'),
  (10,'ICT','ICT10_B09'),
  (10,'ICT','ICT10_B10'),
  (10,'ICT','ICT10_B11'),
  (10,'ICT','ICT10_B12'),
  (10,'ICT','ICT10_B13'),
  (10,'ICT','ICT10_B14'),
  (10,'ICT','ICT10_B15'),
  (10,'ICT','ICT10_B16'),
  (10,'ICT','ICT10_B17'),
  (10,'ICT','ICT10_B18'),
  (10,'ICT','ICT10_B19'),
  (10,'ICT','ICT10_B20'),
  (10,'ICT','ICT10_B21'),
  (10,'ICT','ICT10_B22'),
  (10,'ICT','ICT10_B23'),
  (10,'ICT','ICT10_B24'),
  (10,'ICT','ICT10_B25'),
  (10,'ICT','ICT10_B26'),
  (10,'ICT','ICT10_B27'),
  (10,'ICT','ICT10_B28'),
  (10,'ICT','ICT10_B29'),
  (10,'ICT','ICT10_B30'),
  (10,'ICT','ICT10_B31'),
  (10,'ICT','ICT10_B32'),
  (10,'ICT','ICT10_B33'),
  (10,'ICT','ICT10_B34'),
  (10,'CS','ICT10_B01'),
  (10,'CS','ICT10_B02'),
  (10,'CS','ICT10_B03'),
  (10,'CS','ICT10_B04'),
  (10,'CS','ICT10_B05'),
  (10,'CS','ICT10_B06'),
  (10,'CS','ICT10_B07'),
  (10,'CS','ICT10_B08'),
  (10,'CS','ICT10_B09'),
  (10,'CS','ICT10_B10'),
  (10,'CS','ICT10_B11'),
  (10,'CS','ICT10_B16'),
  (10,'CS','ICT10_B17'),
  (10,'CS','ICT10_B18'),
  (10,'CS','ICT10_B19'),
  (10,'CS','ICT10_B20'),
  (10,'CS','ICT10_B21'),
  (10,'CS','ICT10_B22'),
  (10,'CS','ICT10_B23'),
  (10,'CS','ICT10_B24'),
  (10,'CS','ICT10_B25'),
  (10,'CS','ICT10_B26'),
  (10,'CS','ICT10_B27'),
  (10,'CS','ICT10_B28'),
  (10,'CS','ICT10_B29'),
  (10,'CS','ICT10_B30'),
  (10,'CS','ICT10_B31'),
  (10,'CS','ICT10_B32'),
  (10,'CS','ICT10_B33'),
  (10,'CS','ICT10_B34'),
  (11,'ICT','ICT11_B01'),
  (11,'ICT','ICT11_B02'),
  (11,'ICT','ICT11_B03'),
  (11,'ICT','ICT11_B04'),
  (11,'ICT','ICT11_B05'),
  (11,'ICT','ICT11_B06'),
  (11,'ICT','ICT11_B07'),
  (11,'ICT','ICT11_B08'),
  (11,'ICT','ICT11_B09'),
  (11,'ICT','ICT11_B10'),
  (11,'ICT','ICT11_B11'),
  (11,'ICT','ICT11_B12'),
  (11,'ICT','ICT11_B13'),
  (11,'ICT','ICT11_B14'),
  (11,'ICT','ICT11_B15'),
  (11,'ICT','ICT11_B16'),
  (11,'ICT','ICT11_B17'),
  (11,'ICT','ICT11_B18'),
  (11,'ICT','ICT11_B19'),
  (11,'ICT','ICT11_B20'),
  (11,'ICT','ICT11_B21'),
  (11,'ICT','ICT11_B22'),
  (11,'ICT','ICT11_B23'),
  (11,'ICT','ICT11_B24'),
  (11,'ICT','ICT11_B25'),
  (11,'ICT','ICT11_B26'),
  (11,'ICT','ICT11_B27'),
  (11,'ICT','ICT11_B28'),
  (11,'ICT','ICT11_B29'),
  (11,'ICT','ICT11_B30'),
  (11,'ICT','ICT11_B31'),
  (12,'ICT','ICT12_B01'),
  (12,'ICT','ICT12_B02'),
  (12,'ICT','ICT12_B03'),
  (12,'ICT','ICT12_B04'),
  (12,'ICT','ICT12_B05'),
  (12,'ICT','ICT12_B06'),
  (12,'ICT','ICT12_B07'),
  (12,'ICT','ICT12_B08'),
  (12,'ICT','ICT12_B09'),
  (12,'ICT','ICT12_B10'),
  (12,'ICT','ICT12_B11'),
  (12,'ICT','ICT12_B12'),
  (12,'ICT','ICT12_B13'),
  (12,'ICT','ICT12_B14'),
  (12,'ICT','ICT12_B15'),
  (12,'ICT','ICT12_B16'),
  (12,'ICT','ICT12_B17'),
  (12,'ICT','ICT12_B18'),
  (12,'ICT','ICT12_B19'),
  (12,'ICT','ICT12_B20'),
  (12,'ICT','ICT12_B21'),
  (12,'ICT','ICT12_B22'),
  (12,'ICT','ICT12_B23'),
  (12,'ICT','ICT12_B24'),
  (12,'ICT','ICT12_B25'),
  (12,'ICT','ICT12_B26'),
  (12,'ICT','ICT12_B27'),
  (12,'ICT','ICT12_B28')
on conflict do nothing;
create table if not exists public.class_course_settings (
  class_name text primary key check (length(trim(class_name)) between 1 and 80),
  grade smallint not null check (grade in (10,11,12)),
  track text not null check (track='ICT' or (track='CS' and grade=10)),
  unique(class_name,grade,track)
);
create table if not exists public.lesson_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references public.profiles(id),
  class_name text not null,
  grade smallint not null,
  track text not null,
  lesson_id text not null,
  title text not null check (length(trim(title)) between 1 and 150),
  instructions text not null default '' check (length(instructions)<=2000),
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  foreign key(class_name,grade,track) references public.class_course_settings(class_name,grade,track),
  foreign key(grade,track,lesson_id) references public.curriculum_lessons(grade,track,lesson_id),
  check (due_at>created_at),
  check (cancelled_at is null or cancelled_at>=created_at)
);
create table if not exists public.assignment_submissions (
  assignment_id uuid not null references public.lesson_assignments(id),
  student_id uuid not null default auth.uid() references public.profiles(id),
  submitted_at timestamptz not null default now(),
  primary key(assignment_id,student_id)
);
create index if not exists idx_lesson_assignments_class on public.lesson_assignments(class_name,due_at);
create index if not exists idx_lesson_assignments_teacher on public.lesson_assignments(teacher_id,due_at);
create index if not exists idx_assignment_submissions_student on public.assignment_submissions(student_id,assignment_id);

-- Security-definer functions only answer a scoped membership predicate; no arbitrary data return.
create or replace function private.is_class_teacher(target_class text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.profiles p join public.teacher_classes tc on tc.teacher_id=p.id
    where p.id=(select auth.uid()) and p.role='teacher' and tc.class_name=target_class);
$$;
create or replace function private.is_class_student(target_class text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='student' and p.class_name=target_class);
$$;
create or replace function private.can_submit_assignment(target_assignment uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.lesson_assignments a join public.lesson_progress lp
    on lp.lesson_id=a.lesson_id and lp.user_id=(select auth.uid()) and lp.status='done'
    where a.id=target_assignment and a.cancelled_at is null and private.is_class_student(a.class_name)
    and exists(select 1 from public.teacher_classes tc join public.profiles p on p.id=tc.teacher_id and p.role='teacher'
      where tc.teacher_id=a.teacher_id and tc.class_name=a.class_name));
$$;
create or replace function private.can_read_submission(target_assignment uuid,target_student uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.lesson_assignments a join public.profiles s on s.id=target_student
    where a.id=target_assignment and s.role='student' and s.class_name=a.class_name
    and ((s.id=(select auth.uid())) or (a.teacher_id=(select auth.uid()) and private.is_class_teacher(a.class_name))));
$$;
revoke all on function private.is_class_teacher(text),private.is_class_student(text),private.can_submit_assignment(uuid),private.can_read_submission(uuid,uuid) from public;
grant execute on function private.is_class_teacher(text),private.is_class_student(text),private.can_submit_assignment(uuid),private.can_read_submission(uuid,uuid) to authenticated;

alter table public.curriculum_lessons enable row level security;
alter table public.class_course_settings enable row level security;
alter table public.lesson_assignments enable row level security;
alter table public.assignment_submissions enable row level security;
create policy curriculum_read on public.curriculum_lessons for select to authenticated using (true);
create policy class_course_read on public.class_course_settings for select to authenticated
  using (private.is_class_teacher(class_name) or private.is_class_student(class_name));
create or replace function private.assignment_teacher_active(target_teacher uuid,target_class text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.teacher_classes tc join public.profiles p on p.id=tc.teacher_id and p.role='teacher'
    where tc.teacher_id=target_teacher and tc.class_name=target_class);
$$;
revoke all on function private.assignment_teacher_active(uuid,text) from public;
grant execute on function private.assignment_teacher_active(uuid,text) to authenticated;
create policy assignment_read on public.lesson_assignments for select to authenticated
  using ((teacher_id=(select auth.uid()) and private.is_class_teacher(class_name)) or
         (private.is_class_student(class_name) and private.assignment_teacher_active(teacher_id,class_name)));
create policy assignment_create on public.lesson_assignments for insert to authenticated
  with check (teacher_id=(select auth.uid()) and private.is_class_teacher(class_name) and cancelled_at is null);
create policy submission_read on public.assignment_submissions for select to authenticated
  using (private.can_read_submission(assignment_id,student_id));
create policy submission_create on public.assignment_submissions for insert to authenticated
  with check (student_id=(select auth.uid()) and private.can_submit_assignment(assignment_id));

revoke all on public.curriculum_lessons,public.class_course_settings,public.lesson_assignments,public.assignment_submissions from anon,authenticated;
grant select on public.curriculum_lessons,public.class_course_settings,public.lesson_assignments,public.assignment_submissions to authenticated;
-- Client cannot set teacher_id, student_id, created_at, submitted_at, cancelled_at or IDs.
grant insert(class_name,grade,track,lesson_id,title,instructions,due_at) on public.lesson_assignments to authenticated;
grant insert(assignment_id) on public.assignment_submissions to authenticated;

-- Cancel is irreversible via the client and retains all history; only the owner still assigned to this class.
create or replace function public.cancel_lesson_assignment(target_assignment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.lesson_assignments a set cancelled_at=now()
    where a.id=target_assignment and a.teacher_id=(select auth.uid()) and a.cancelled_at is null
    and private.is_class_teacher(a.class_name);
  return found;
end;
$$;
revoke all on function public.cancel_lesson_assignment(uuid) from public,anon;
grant execute on function public.cancel_lesson_assignment(uuid) to authenticated;
commit;
