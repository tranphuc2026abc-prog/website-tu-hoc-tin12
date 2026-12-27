# G6 — CI evidence verified after interrupted session

Date: 2026-12-27 (Asia/Ho_Chi_Minh). This is a technical handover record, **not approval** of learning content or permission to deploy.

## Identified stopping point
- PR [#88](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/pull/88) remains open and **draft**, branch `pks-dl/master-001-phase1-20261226`.
- Head `f137ca315e4991ac3bf1b9be965df5ea9e2b253a` (`G6: lazy-load verified exam bank, fix keyboard-scroll and retained self-checks, complete draft editorial triage`), timestamp 2026-12-27 01:08:37 UTC.
- Base `main` at `d86202963a0d23bc992906394ed67b8d9b8a1586`. No production merge or Supabase deployment authorized.

## Verified via GitHub Actions API
All three workflows on **this exact head SHA** are completed/success:
1. [Question bank E2E, run 52035997141](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52035997141).
2. [Supabase isolated integration, run 52035997131](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52035997131). This is local/isolated, not hosted staging.
3. [Validate and deploy Tin hoc 12, run 52035997128](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52035997128). The validate job succeeded; the deploy job was correctly skipped for this PR. Includes content regression, matrix, browser E2E, graduated exam checks, offline packs, and G6 browser/security gate.
- The validate workflow uploaded `g6-quality` artifact ID **17946252066** and `github-pages` artifact ID **17946341762**.
- Earlier run 52035092840 failed G6 quality on 6.67 MB eager-loaded graduation browser data and 4 scrollable-region-focusable findings. Later head `f137ca3` updated lazy loading and focus controls, and the whole quality gate has now passed. **Do not reopen the old regression as unresolved unless new evidence appears**.
- Evidence scope: checks passing on the built PR candidate; no claim of manual WCAG certification, Lighthouse score, hosted Edge/RLS tests or production site parity.

## Scorecard
Existing G6 candidate score is **66/100**, conditional on all three CI runs passing. With the now verified CI outcomes, record **66/100 as the internal PR-candidate evidence score only**. No independent acceptance score has been established. The prior scorecard remains authoritative for itemized points.

## Unresolved gates (do not mark completed automatically)
1. Teacher expert acceptance of all 93 lessons, PPCT, 1,375 cognition labels and 644 quarantined drafts (currently `human_approved=0`). The 222 priority and 422 standard records are editorial triage, not approval. Require verifiable review receipts and lesson/answer/rubric evidence.
2. Live hosted Supabase staging: separate test workspace, real auth/JWT, RLS with two fake classes/two teachers/two students, Edge function, password reset, cross-device sync, disconnected/reconnect conflict, throttling, and session revocation. Do not touch production accounts.
3. Independently recorded Lighthouse/Core Web Vitals and manual accessibility on multiple browsers/real devices, and assistive-technology check.
4. Formal assessment scoring integrity on trusted server; teacher workflow and class/stream PPCT validation, CS 11–12 scope decision, content copyright/licensing review.
5. Staging release rollback drill, professional approval, supervised user pilot and post-release exact-SHA verification.
6. PR #87 remains separate draft and must not be merged as part of #88 without independent acceptance.

## Safe next action
Preserve the G6 green head and evidence. Address one testable open gate at a time on a new follow-up branch based on the verified PR head, with an isolated PR and CI. Keep #88 draft until human and deployment gates clear. Do not import 644 draft questions to the public bank, invent review receipts, change thresholds to force green, or infer production correctness from CI.
