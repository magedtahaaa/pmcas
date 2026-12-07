# Security

PMCAS is a development-stage local consultant tool. The Workbench has local authentication and scoped role checks covered by regression tests. The original Next.js manual audit runtime requires its own authentication integration before hosted use. Public deployment remains gated on the staging checks in docs/LAUNCH_PLAN.md.

## Report a vulnerability

GitHub private vulnerability reporting is enabled for this repository. Use [the Security advisories page](https://github.com/magedtahaaa/pmcas/security/advisories) and select **Report a vulnerability** while signed in to GitHub. Reports are private to the repository security workflow. Do not post vulnerabilities, credentials or client information in public issues. If the private reporting option is unavailable, do not publish sensitive details in an issue.

Include affected versions, impact and a minimal reproduction using synthetic data. Maged Taha is the primary maintainer; no response or remediation SLA is promised. No stable version currently receives a separate maintenance guarantee.

Use fresh local database credentials, never seed client databases, and never commit actual environment files or client exports. Dependency alerts and secret protection are enabled in the repository; they do not replace code review and testing.

## Local verification

See [readiness review](docs/READINESS_REVIEW.md) for the security changes, test scope and remaining deployment controls. Run the Workbench security and PostgreSQL regression suites before releasing changes. Automated dependency checks report known advisories at the time of the scan.
