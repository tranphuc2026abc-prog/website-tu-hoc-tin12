-- Explicit service-side grants for Supabase projects with automatic Data API grants disabled.
-- The account Edge handler uses service_role for profile lookup/update and roster lookup.
-- Administrative provisioning also needs roster and class-course management.
-- Do not grant any extra rights to the anonymous or authenticated browser roles.
BEGIN;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT ON public.profiles TO service_role;
GRANT UPDATE (display_name, role, class_name, student_code, birth_date) ON public.profiles TO service_role;
GRANT SELECT, INSERT, DELETE ON public.teacher_classes TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_course_settings TO service_role;
COMMIT;
