# PMCAS Workbench acceptance evidence

Reviewed 6 December 2026 on the MacBook. Repository baseline: `14d5631`. The existing track was preserved and the owner-supplied AI Studio code was added under `workbench/`. AI Studio Code export and source inspection confirmed eight screens, six automated checks and an in-memory server with an unconnected Prisma schema. A working PostgreSQL store and local session flow were added here.

| ID | Observed result | Status |
| --- | --- | --- |
| AC-01 | Demo analyst denied access to the second client's data and to workspace settings. PostgreSQL test checked unauthenticated owner instance access and demo sign-in isolation. | Passed for local cases; complete staging matrix pending |
| AC-02 | Both CSV types previewed and imported against PostgreSQL. A replacement CSV was committed from the browser, and the dashboard showed source and metric drill-down. | Passed for tested local inputs |
| AC-03 | Duplicate grain rejected without replacing active data in the API regression suite. PostgreSQL replay returned an existing revision. | Passed for tested local inputs |
| AC-04 | API tests verified revision replacement and historical report values. Browser confirmed a replacement and PostgreSQL preserved exact report bytes after restart. | Passed for tested local inputs |
| AC-05 | Exact CPC 5, CPA 25, CVR 20%, ROAS 3 and unavailable cases verified by the regression suite. | Passed for provided fixtures |
| AC-06 | Signed discrepancy −20% and incompatible attribution verified by the regression suite. | Passed for provided fixtures |
| AC-07 | Deterministic findings and stale-edit conflict verified by regression suite. Browser displayed attached evidence and history. | Passed for tested local cases |
| AC-08 | An audit queued in PostgreSQL completed after reopening the application storage, producing five rule results. Import retries are atomic. | Partial; long-running lease and exhaustion matrix not executed |
| AC-09 | PostgreSQL test downloaded a snapshot after restart and rejected a viewer with no export grant. CSV escaping checked in regression suite. | Passed for tested local roles and formats |
| AC-10 | Both migrations applied to an empty PostgreSQL test database. The local report survived an actual server restart. A synthetic PostgreSQL dump was restored to a separate database and its stored state checksum matched. | Partial; staging restart pending |
| AC-11 | Browser walkthrough covered sign-in, overview, import, audit, findings and snapshot creation. | Partial; full keyboard-only and mobile acceptance not run |
| AC-12 | Core local workflow generated and downloaded a report with Gemini disabled. | Passed locally |

The owner workspace was opened to first-account registration. Real passcodes and customer data were not used in tests. Local edited files and the pre-existing toolchain edits remain visible in the working tree.

## Security and user workflow follow-up

Reviewed 6 December 2026 after the initial acceptance pass.

- The combined local suites pass 60 tests (after the 7 December security, metrics, findings, manual-track and deployment follow-ups) across scoring/CSV, the core Workbench, localization, HTTP/security regressions and PostgreSQL behavior.
- The dependency audit reports zero known advisories after updating Next.js to 16.5.0 and targeted transitive packages.
- A clean temporary copy installed from the frozen lockfile and built the Workbench successfully. This used the existing local package cache.
- The browser walkthrough created the synthetic «متجر مدار · اختبار دورة العمل» client in the practice namespace. The client uses SAR and Asia/Riyadh, and contains a growing campaign and a stalled campaign.
- Both campaign and conversion CSVs were previewed and committed through the normal forms. The walkthrough found and fixed per-row source attribution in mixed conversion batches. After reimport, the growing campaign has seven platform conversions and the stalled campaign has zero. The overview totals agree with this split.
- A new audit completed with five evaluations. A finding was assigned to the practice administrator with a due date and activity note.
- An Arabic report snapshot was created. Markdown, metrics CSV and findings CSV downloads were exercised through the report controls.
- Host spoofing, foreign Origin, form POST, malformed/oversized input, invalid signatures/claims, logged-out session replay, client IDOR, viewer writes, export grants, last-admin changes, invalid dates and formula injection have regression coverage.
- PostgreSQL tests verify logout revocation after restart, rollback of a rejected finding update, retention of deliberate CSV rejection history, rate limiting and immutable report contents.
- A private dump was restored into a new temporary database. The owner and practice namespace state checksums matched. The temporary restore database was removed.

The browser walkthrough used synthetic data and practice personas. An independent hosted penetration test, production infrastructure, public identity provider, scale/soak testing and verified email ownership remain open acceptance gates. See the launch plan and security review.

## Portal and presentation follow-up — 7 December 2026

- Stable unique references survive restart and allocation of new records. Only references already represented by a scoped response are exposed to the browser.
- A real browser walkthrough in the synthetic namespace completed existing client credential login, administrator activation, CSV preview/commit, administrator audit, report creation/publication, portal reading and text download (`RP-2026-0004`). No real client data or user credentials were used.
- Small-screen checks covered portal report layout, homepage/pricing overflow and mobile menu closure on Escape/navigation. Full accessibility certification remains outside this check.
- PostgreSQL regressions verify isolated signup/company allocation, strict payloads, blocked internal routes, pending upload denial, foreign source denial, safe report fields, unpublication, suspension and reference persistence.
- Final checks passed: root tests (7), Workbench tests (19), PostgreSQL scenarios (6), Workbench typecheck/build and dependency audit (zero known advisories).
- Public hosting, email verification/recovery, MFA, billing and the integrated eight-section audit remain open. These results apply to the local tested release.

## GitHub portability check — 7 December 2026

A fresh clone from the public GitHub repository matched all 251 tracked files byte for byte. A dependency install into that isolated clone initially stopped because pnpm required an explicit build-script decision for protobufjs. Its installed postinstall script was inspected: it checks dependency version compatibility. The workspace now explicitly allows that script.

After removing the isolated clone's dependency folders, frozen-lockfile installation succeeded using the existing local package cache. Workbench type checking, all 19 Workbench regression tests and a production build passed from the isolated clone without copying the original node_modules, build output or environment file. This verifies the checked source on this Mac; a different operating system and architecture were not tested.

The repository contains the current application code, branding, samples, database migrations, lockfile and current project documentation. Private environment values, account/client/report database contents, backup dumps, historical conversation and Notion source archives, and recovery/build artifacts remain outside the public repository. GitHub provides source access; it does not host this local application or synchronize its database across devices.
