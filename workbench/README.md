# PMCAS Workbench

The Workbench extends the existing PMCAS repository with the eight screens and audit workflow from the owner's Google AI Studio export. The original Next.js manual audit application still runs with `pnpm dev` from the repository root when port 3001 is free.

## Run on the Mac

From the repository root, install the pinned packages with `pnpm install --frozen-lockfile`. Configure `.env` using `.env.example` and start PostgreSQL with `docker compose up -d --wait`. Run `pnpm exec prisma migrate deploy` and `pnpm --filter pmcas-workbench build`.

- `pnpm --filter pmcas-workbench start` serves the owner workspace on 127.0.0.1:3001. On first launch, create the local owner account with your own email, name and passcode.
- `PMCAS_PORT=3002 pnpm --filter pmcas-workbench start --demo` serves the synthetic workspace on 127.0.0.1:3002 using the same built frontend. Choose a demo persona on the sign-in screen.
- `pnpm --filter pmcas-workbench dev` starts the development version on the default port. Set `PMCAS_PORT` if that port is in use.

In the owner workspace, open **Workspace settings → Add Scoped Client**. Enter the reporting currency and timezone. Open **CSV source setup** to match the account IDs, event keys, credit dates and attribution window to the source exports. Optionally add an analyst or viewer to the client, with an explicit report export grant.

Import aggregate campaign and conversion CSVs under **Data & Imports**. If column names differ, use **Map CSV columns**. Preview validation and replacement impact before committing. Select the imported dates in **Overview** and start an audit under **Audits**. Review evidence and record decisions in **Findings**, then create and download a snapshot under **Reports**.

Conversion counting rules: on the ad-platform side a blank `campaign_id` row is that account's total. It counts only for accounts with no campaign rows for that definition, so it is never added on top of campaign rows. On the independent side a blank `campaign_id` row is the unattributed remainder and is added to the attributed rows. Each conversion row must use its definition's attribution window, and the import's credit date must match the definition. Mismatches are rejected at preview. Daily rows keep the source's calendar day. When a source time zone differs from the client's reporting time zone, the import preview, Overview and the AUD-01/AUD-03 evidence say so; days are not shifted.

For the demo walkthrough, use the Velox client. **Load Full Correction (Nov 01–14)** is a valid replacement. Use **Nov 08–14** for the audit and create a report from a completed run. The sample CSVs in `public/samples` cover a subset of the initial Velox datasets. A replacement of a seeded dataset must cover the full active period. For an append-only exercise, adjust the dates to a nonoverlapping period.

## Storage and operation

The forward Prisma migration adds `WorkbenchState`. Local owner and synthetic mode use different PostgreSQL records, and serialize writes independently. The app persists scoped data, jobs, findings, report snapshots and the session signing key. A request reports success after its transaction commits. The application polls the durable queue for audits. A queued audit is available after restart; the synchronous CSV import is atomic and can be safely submitted again after a failed request.

The application binds to loopback and uses signed HTTP-only cookies for local sessions. The local account setup is allowed once per owner workspace. Gemini is disabled by default. It requires deliberate configuration of `PMCAS_ENABLE_GEMINI_SUMMARY=true`, `PMCAS_GEMINI_MODEL` and the server-side `GEMINI_API_KEY`. The feature sends aggregate report facts when enabled. Deterministic reports are available without this integration. Live Gemini calls were outside this verification.

To back up local data, use the PostgreSQL tools in the Compose service. For example, `docker compose exec -T postgres pg_dump -Fc -U pmcas_user pmcas > private-pmcas.dump` writes a sensitive backup. Store it outside Git with restricted permissions. Test restore into a separate empty database using `pg_restore`. Stop the app or use an isolated test instance when verifying a restore.

The local store uses transactional JSONB, so it does not provide the proposed normalized fact tables, independent per-job execution leases or a hosted OIDC deployment. Staging with managed identity, production scale and API connector validation require separate work. The language toggle sets RTL and translates the interface and recognized audit messages. User-entered content and external identifiers retain their own language. CSV headers remain stable, and readable Markdown reports follow the selected language.

## Verification

```sh
pnpm lint
pnpm test
pnpm --filter pmcas-workbench typecheck
pnpm --filter pmcas-workbench test
pnpm --filter pmcas-workbench build
```

Run the PostgreSQL scenarios against a separate disposable database:

```sh
docker compose exec -T postgres createdb -U pmcas_user pmcas_workbench_test
node workbench/tests/run-postgres-tests.mjs
```

Run `createdb` only on first setup. The runner applies the migrations to the dedicated test database and the scenarios create and clean up their own synthetic namespaces. See [acceptance evidence](ACCEPTANCE.md) for exact coverage and limits.

## Local sample workspace

Run `node --env-file=.env workbench/scripts/import-demo.ts` from the repository root to add the synthetic Velox and Lumen clients to the existing owner's workspace. The import preserves credentials and existing rows and skips samples already present. These clients are labeled Demo.

The Workbench defaults to Arabic and remembers language and theme on this browser. Switch to English with the language control. CSV column names remain stable for importing data into other tools. Markdown exports follow the selected language.

## Local release checks

Run `node --test workbench/tests/security.test.ts workbench/tests/localization.test.ts` from the repository root alongside the existing checks. Use `node workbench/scripts/backup-local.mjs` to create a private database dump and `node workbench/scripts/verify-backup.mjs /absolute/path/to/backup.dump` to test restoration in an automatically created temporary database.

The production Workbench enforces local hosts and same-origin JSON writes. It provides CSP and other browser security headers. Logout revocations persist across restarts. Existing password hashes upgrade after successful login. Hosted operation requires the controls and launch gates described in [launch plan](../docs/LAUNCH_PLAN.md).

After updating from the initial conversion parser, reimport mixed-source conversion batches to apply the corrected per-row account attribution. Parser version 2 prevents an old matching file from silently bypassing this correction. Existing historical snapshots retain their original metrics.

## Public pages and client portal

Open `/` for the bilingual marketing homepage, `/pricing` for quote-based service scopes, and `/sign-up` for client registration. A signup creates a separate company with pending access. The owner workspace must first have its administrator configured. The administrator reviews requests under Settings → Client portal requests. Approved clients can preview and commit their own CSV files, view published report summaries, download text reports and request a plan review. The portal offers a refresh action and refreshes data when changing sections.

Create a report in the internal Reports screen, then explicitly publish it to the client. Unpublish removes it from portal listings and downloads. Internal notes and Gemini drafts are excluded from portal responses. Suspension blocks portal API access. Client accounts cannot use internal workspace APIs, and are excluded from passwordless synthetic persona sign-in.

Business references are stored durably and displayed in the interface and report filenames. Existing database IDs and CSV schemas remain stable. References are presentation identifiers, not access tokens; every request still requires authorization.

This is a local development flow. Email verification/recovery, administrator MFA, client invitations, payments and automatic plan entitlements are not implemented. Plan confirmation records review of scope, not payment. See the [current launch gates](../docs/LAUNCH_PLAN.md).
