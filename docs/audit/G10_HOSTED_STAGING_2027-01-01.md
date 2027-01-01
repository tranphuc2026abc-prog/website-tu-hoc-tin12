# G10 — hosted staging: 01/01/2027

- Hosted project `pks-tin-hoc-staging` ref `jqfutmmnajwhketdbkzo`, Free, Healthy; distinct from production. No production modifications.
- SQL Editor preflight before migration: 0 public base tables, 0 Auth users. Applied four exact migrations from `ce643cef4782ebd719262d8a48655a1555eb2501` inside a guarded transaction. Result: Success. No rows returned.
- Postflight query on the hosted project: app_tables=9, rls_enabled=9, auth_users=0, seeded_lessons=119, policies=16, service_profiles=false, anon_profiles=false. The service-role check exposed a missing explicit grant with automatic Data API grants disabled. The four original migrations assume platform defaults for service-role access; the anonymous deny is correct.
- New migration `202701010001_service_role_explicit_grants.sql` explicitly grants the Edge account handler's profile read/column update, plus roster and class settings administration. No new anon/authenticated grants. Clean PGlite role fixtures now model service_role without implicit privileges; added a regression subtest. CI pending; not yet represented as passed.
- Hosted JWT/Auth, deployed Edge runtime, real role tests, safe release, and curriculum approvals are still unverified. Score floor remains 67/100 from G8. No production merge or deployment.
