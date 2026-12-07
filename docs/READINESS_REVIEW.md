# PMCAS readiness review

Reviewed 7 December 2026 against the local working tree.

## Product coverage

The current Workbench provides scoped workspaces, campaign and conversion CSV intake, metric reconciliation, five deterministic audit rules, finding triage, report snapshots, local credentials, Arabic presentation and RTL.

The original Next.js track contains eight consultant audit sections, responses, evidence, recommendations and experiments. These belong to a separate runtime and data model. A unified eight-section workflow through the Workbench remains an implementation milestone. The active five-rule engine covers data quality and campaign performance.

| Area | Observed status | Remaining acceptance |
| --- | --- | --- |
| CSV intake | Preview, validation, version replacement, replay and row errors | Real supplier files and large-volume limits |
| Conversion reconciliation | Scoped metrics and attribution compatibility | Historical mixed-source batches require reimport to correct attribution |
| Manual audit | Eight-section Next.js workflow | Integration with Workbench authentication and client routing |
| Finding workflow | Assignment, evidence, lifecycle validation, concurrency checks and safe published client summaries | Unified consultant approval policy across eight sections |
| Reporting | Immutable internal snapshots, admin publication/revocation and client text downloads | Branded PDF and unified eight-section report |
| Accounts | Internal roles plus isolated client signup, company creation, manual approval and suspension | Email ownership verification, recovery, MFA and invitations |
| Operation | Loopback services, database migrations, private backup and verified restore | Staging, managed secrets, HTTPS and operational monitoring |
| Marketing | Responsive bilingual homepage, sample outputs and signup journey | Hosted content approval and service limits |
| Pricing | Three package scopes and persistent quote requests | Actual costs, prices, entitlements and billing |

## Changes from the security and usability review

- Next.js updated to 16.5.0, with targeted updates for vulnerable transitive packages.
- Source-account writes now check the owning workspace.
- Logout records a digest of the revoked session in durable storage.
- Token validation checks the claim types, issued time, expiration and maximum lifetime.
- New sessions bind to the stored credential version. Existing pre-upgrade sessions expire within their original twelve-hour lifetime and can be revoked on logout.
- New password hashes use scrypt with N=131072, r=8, p=1. Existing hashes are accepted and upgraded after successful credential login.
- The last workspace administrator is protected from accidental demotion.
- Failed mutations roll back. Rejected CSV imports deliberately retain their validation history.
- JSON requests, local trusted hosts, same-origin writes, body limits and production security headers are enforced.
- Dates and overview source selections are checked against the selected client.
- Explicit booleans are required for summary approval.
- Conversion CSV rows resolve each external source to its internal account. Mixed-source revision replacements cover affected accounts together.
- Numeric translation boundaries preserve values such as 10 conversions.
- Technical CSV header examples remain copyable in their original schema.
- Report creation chooses a completed audit and bodyless JSON actions receive the appropriate header.
- The production bundle is split into application, React and chart assets.
- Idle audit polling avoids reading and locking the full JSON document when no queued work exists.

## Verification scope

The local automated suite exercises authentication, signature validation, logout replay, CSRF and host checks, role boundaries, cross-client object access, export grants, malformed and oversized input, formula injection, invalid dates, persistence, restart, rate limiting and transaction rollback.

A successful local run does not establish hosted security. Production readiness depends on a trusted-origin deployment configuration, HTTPS, shared rate limiting, managed identity, isolation under load, secret management, off-device backups and an independent staging assessment.

## Backup handling

The private backup generated during this review is stored outside the Git repository under the parent private-backups directory with restricted permissions. Restore verification creates a fresh temporary database, checks the owner and demo state hashes against the live database, and removes only that temporary database. Future writes after a backup can legitimately cause its checksum comparison with live data to differ.

Backups contain confidential data and must receive encrypted off-device storage and a retention policy before hosted operation.

## Next implementation milestone

The homepage, client portal, reviewed registration, report publication and quote-based plans are implemented locally. The browser walkthrough completed client CSV intake through administrator audit and published report download. The automated suite passes 60 tests (13 scoring/reporting/CSV, 39 Workbench, 8 PostgreSQL); the dependency audit reports no known advisories. Unify the manual eight-section audit model next, then complete verified identity and hosted release gates in LAUNCH_PLAN.md. Hosting steps for a single HTTPS server are in DEPLOYMENT.md. The project remains a development release.
