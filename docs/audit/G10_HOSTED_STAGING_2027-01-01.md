# G10 — hosted staging: 01/01/2027

- Hosted project `pks-tin-hoc-staging` ref `jqfutmmnajwhketdbkzo`, Free, Healthy; distinct from production. No production modifications.
- SQL Editor preflight before migration: 0 public base tables, 0 Auth users. Applied four exact migrations from `ce643cef4782ebd719262d8a48655a1555eb2501` inside a guarded transaction. Result: Success. No rows returned.
- Postflight query on the hosted project: app_tables=9, rls_enabled=9, auth_users=0, seeded_lessons=119, policies=16, service_profiles=false, anon_profiles=false. The service-role check exposed a missing explicit grant with automatic Data API grants disabled. The four original migrations assume platform defaults for service-role access; the anonymous deny is correct.
- New migration `202701010001_service_role_explicit_grants.sql` explicitly grants the Edge account handler's profile read/column update, plus roster and class settings administration. No new anon/authenticated grants. Clean PGlite role fixtures now model service_role without implicit privileges; added a regression subtest. CI pending; not yet represented as passed.
- Hosted JWT/Auth, deployed Edge runtime, real role tests, safe release, and curriculum approvals are still unverified. Score floor remains 67/100 from G8. No production merge or deployment.

## Executed follow-up
- Grant migration committed as `93d01b9a91cb4d4e8f979e4ba5b9cc957120684c`, applied verbatim on the hosted staging editor (copy-back normalized newlines identical; result SUCCESS).
- Hosted SQL transaction: created four synthetic Auth rows (two teachers/two students), verified auth trigger ignores self-asserted teacher metadata, service-role updates/rosters/class settings, exact student and teacher class visibility, denied browser profile role/class grants. The query ended with ROLLBACK then returned `PASS: hosted PostgreSQL service grants, trigger, synthetic roster and RLS; rolled back`, `auth_users=0`.
- Actual isolated integration workflow [53135061319](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53135061319) SUCCESS; question-bank workflow [53135061307](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53135061307) SUCCESS. Pages [53135061306](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53135061306) passed the regression step including `explicit service grants work with automatic grants absent` but the Lighthouse mobile performance gate still failed. No deployment, no score increase yet.
- This is real hosted PostgreSQL under simulated SQL claim/role, not hosted Auth token issuance, PostgREST network isolation or Edge deployment. The complete gate is still OPEN.

## Reproducible SQL smoke (staging ONLY; verify project ref before running; no production)
```sql
BEGIN;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM auth.users) THEN RAISE EXCEPTION 'staging must still have zero users'; END IF;
 IF NOT has_table_privilege('service_role','public.profiles','SELECT') OR NOT has_column_privilege('service_role','public.profiles','role','UPDATE') OR NOT has_table_privilege('service_role','public.teacher_classes','SELECT,INSERT,DELETE') THEN RAISE EXCEPTION 'missing service grants'; END IF;
 IF has_table_privilege('anon','public.profiles','SELECT') OR has_column_privilege('authenticated','public.profiles','role','UPDATE') OR has_column_privilege('authenticated','public.profiles','class_name','UPDATE') THEN RAISE EXCEPTION 'unexpected browser grants'; END IF;
END $$;
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
('00000000-0000-4000-8000-000000000011','pks-stage-teacher-a@example.invalid','{"display_name":"SYN teacher A","role":"teacher"}'),
('00000000-0000-4000-8000-000000000012','pks-stage-teacher-b@example.invalid','{"display_name":"SYN teacher B","role":"teacher"}'),
('00000000-0000-4000-8000-000000000013','pks-stage-student-a@example.invalid','{"display_name":"SYN student A","role":"teacher"}'),
('00000000-0000-4000-8000-000000000014','pks-stage-student-b@example.invalid','{"display_name":"SYN student B"}');
SET LOCAL ROLE service_role;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.profiles WHERE role='student')<>4 THEN RAISE EXCEPTION 'Auth trigger or metadata escalation'; END IF;
END $$;
UPDATE public.profiles SET role='teacher' WHERE id IN ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012');
UPDATE public.profiles SET class_name='SYN-A' WHERE id='00000000-0000-4000-8000-000000000013';
UPDATE public.profiles SET class_name='SYN-B' WHERE id='00000000-0000-4000-8000-000000000014';
INSERT INTO public.teacher_classes(teacher_id,class_name) VALUES ('00000000-0000-4000-8000-000000000011','SYN-A'),('00000000-0000-4000-8000-000000000012','SYN-B');
INSERT INTO public.class_course_settings(class_name,grade,track) VALUES ('SYN-A',10,'ICT'),('SYN-B',10,'CS');
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000013',true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.profiles)<>1 OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id='00000000-0000-4000-8000-000000000013') THEN RAISE EXCEPTION 'student profile isolation'; END IF;
 IF EXISTS(SELECT 1 FROM public.class_course_settings WHERE class_name='SYN-B') THEN RAISE EXCEPTION 'student class settings isolation'; END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.profiles WHERE role='student')<>1 OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id='00000000-0000-4000-8000-000000000013') THEN RAISE EXCEPTION 'teacher roster isolation'; END IF;
 IF EXISTS(SELECT 1 FROM public.class_course_settings WHERE class_name='SYN-B') THEN RAISE EXCEPTION 'teacher class settings isolation'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
SELECT 'PASS: hosted PostgreSQL service grants, trigger, synthetic roster and RLS; rolled back' AS check_result, (SELECT count(*) FROM auth.users) AS auth_users;
```

Edge dashboard staging-only attempt: exact index.ts and handler.mjs from PR, editor copy-back equals source (normalized newlines), no unimported files. Deploy clicked; no confirmation or published function listed even after independently reloading function list; retried once with same result. **Not deployed or tested.** SQL smoke remains valid, hosted JWT/PostgREST/Edge gate OPEN. No changes to production. No secrets requested or transferred.
