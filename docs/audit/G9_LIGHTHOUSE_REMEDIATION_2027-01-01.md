# G9 Lighthouse remediation — 01/01/2027

Baseline G9 head `ce643cef4782ebd719262d8a48655a1555eb2501`, actual [Pages CI run 53133118339](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53133118339), artifact [18398994501](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53133118339/artifacts/18398994501) (downloaded and inspected raw Lighthouse reports). All desktop tests passed, all accessibility scores 1.00, all best practices 0.96. Three mobile course routes failed the mandatory 0.80 performance threshold:

| Route | Score | LCP ms | CLS | Total transfer bytes |
|---|---:|---:|---:|---:|
| grade 10 ICT | .62 | 4207 | .841 | 1,825,611 |
| grade 11 | .75 | 3005 | .424 | 1,548,687 |
| grade 12 lesson B07 | .69 | 4057 | .367 | 1,060,630 |

The actual network reports show unnecessary eager download of the entire grade's lessons and questions before any route renders. Layout-shift reports identify `#pks-course-tools` (576px tall on mobile due to inheriting the main wrapper's min-height) and late changes in header layout. Also, explicit flex display on hidden privileged buttons can override the native hidden behavior.

Fixes:
- Build exact per-lesson terms and technically usable-question counts from published files in the staged artifact, before hashing the offline manifest. Drafts remain excluded; no question approvals changed.
- Metadata-only home/catalog; route-scoped lesson/question scripts; practice/progress questions only; review/search load needed data. Deduplicate inflight requests, fail closed on missing payload and allow retry, guard late responses across navigation. Raw source/single-file without generated metadata retains previous loading semantics.
- Compact tools with stable header controls and a mobile grid; initial disabled cloud control is replaced by actual login, hidden role-only controls correctly hidden. No release or production changes.
- Added 3 Python fixture tests (all passed in workspace); generated summary for all 93 local preview lessons and rebuilt offline manifests. New browser integration tests assert zero home/catalog payloads, targeted one-lesson load, practice behavior, missing-file retry and stale navigation. JS syntax checks passed. Local Chromium executable unavailable, so browser tests and Lighthouse must run on GitHub Actions; thresholds unchanged. Use CI raw report before awarding points.

First remediation CI [53135912218](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53135912218): all source regression and build steps passed. New staged browser step confirmed grade 10/11/12 metadata-only home and catalog, targeted lesson and question-only practice. Test stopped after retry on a test assertion erroneously expecting one `.map` container; home has seven topic maps (actual 7). Fixed assertion to require ALL catalog lesson cells and current home route plus zero lesson sheets; this strengthens route-level verification rather than weakening it. Lighthouse not reached yet. Isolated Supabase and Question Bank workflows SUCCESS.
