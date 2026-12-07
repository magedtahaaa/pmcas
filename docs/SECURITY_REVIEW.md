# Local security review

Review date 7 December 2026. Scope includes the local Workbench API, its PostgreSQL persistence, the browser workflow, dependency audit and the preserved Next.js runtime build. Adversarial requests target local test instances and synthetic fixtures.

## Remediation evidence

| Finding | Change | Regression evidence |
| --- | --- | --- |
| Cross-workspace source-account update | Source account must belong to a client in the authorized workspace | Foreign account write rejected |
| Session usable after logout | Store session-token digest and expiry on logout | Reuse rejected immediately and after database reopen |
| Incomplete signed-claim validation | Bound token length and validate claim types, times, signature and lifetime | Malformed, expired, tampered and overlong sessions rejected |
| Credential changes leave new sessions valid | New token includes a credential version derived by HMAC | Changing the stored credential invalidates its token |
| Older password work factor | scrypt N=131072, r=8, p=1 for new hashes with upgrade on successful login | Credential registration and durable login scenarios pass |
| Final administrator can be demoted | Reject removal of the last active workspace administrator role | Mutation rejected and role retained |
| Rejected operations could commit partial data | Roll back failed operations and explicitly retain deliberate CSV validation rejections | Finding fields unchanged on failure; rejected import history persists |
| Coerced summary approval | Require an explicit boolean | API schema enforces the approval type |
| Mixed conversion-source attribution | Resolve each CSV source ID within the selected client and include affected account sets in replacement checks | Campaign counts match summary and repeated alternate-anchor imports retain totals |
| Translation could alter numeric thresholds | Include digit boundaries in phrase matching | 10 conversions retains the value 10 |
| Known dependency advisories | Next.js 16.5.0 and constrained transitive updates | pnpm audit reports zero known advisories |
| Logged-out session revived by re-encoding its signature (7 Dec follow-up) | Compare the canonical base64url signature text and also revoke by session ID | Every alternate final-character encoding is rejected before and after logout |
| Path spelling skipped auth rate limit and export log (7 Dec follow-up) | Exact, case-sensitive API routing; rate-limit bucket and download detection normalize spellings | /LOGIN and /login/ return 404 and share the login bucket; download variants return 404 without an export entry |
| Rule configuration for a client outside the workspace (7 Dec follow-up) | Client must belong to the administered workspace | Foreign and nonexistent client IDs rejected with no new configuration |
| Optional Gemini call held the namespace write lock (7 Dec follow-up) | Authorize and call the provider against a read snapshot, then save the draft in a short transaction; 12-second client-side timeout | Concurrent write commits while a provider call is outstanding; unauthorized callers never reach the provider |

The initial dependency scan reported one critical, three high and nine moderate advisories. These are dependency alerts, and their applicability depends on the code paths and platform. The final scan returned zero at the time of this review.

## Defenses exercised

- Signed HTTP-only same-site session cookies, generic invalid-credential errors, bounded credential input and a local authentication request limit.
- Host allowlist, same-origin JSON writes, production CSP, anti-framing, no-sniff, restrictive referrer and browser-permission policies.
- Server-side workspace/client authorization on object reads and writes, with separate export permission.
- Scoped source IDs, date range checks, JSON body bounds and explicit request schemas.
- Formula-safe CSV text export and UTF-8 output.
- Parameterized database queries and row-locked state updates.
- Private backup permissions, restoration in a temporary database and stored-state comparison.

## Limits before Internet deployment

The runtime deliberately binds to loopback and trusts local origins. A public deployment requires its own HTTPS origin and trusted-proxy configuration. Secure cookies are configurable with PMCAS_SECURE_COOKIES=true, and that setting must match HTTPS delivery.

Local authentication limits are in process and shared across the local namespace. A multi-instance public service needs a shared limiter, account-aware abuse controls and monitoring. Sessions created before this update retain their original maximum twelve-hour lifetime, with logout revocation supported. Newly issued credential-bound tokens support invalidation when credentials change.

The PostgreSQL owner uses local development database permissions. Staging needs least-privilege runtime and migration roles, managed secrets, database network isolation, encrypted remote backups and recovery drills. The JSON document model serializes writes per namespace and needs workload testing before larger deployments.

The original manual Next.js runtime has no integration with Workbench authentication. Its routes must receive authentication and tenant checks before public exposure.

Local client signup and administrator-reviewed activation are implemented. Client sessions are restricted to portal routes; company scope is derived server-side. Only published reports are returned, with explicit safe fields excluding internal notes and AI drafts. Regression tests cover role injection, foreign-company/source IDs, pending upload denial, publication/revocation, suspension and stable references after restart. Demo persona sign-in cannot impersonate a registered portal account. Publication and account review are recorded in the activity log.

Email ownership verification/recovery, administration MFA, invitations, shared account-aware abuse controls and a hosted file storage/retention policy remain open. Manual approval is not proof of email ownership. Test these controls on staging before opening Internet registration.

The review does not establish protection against unknown vulnerabilities or certify every browser and attack path. An independent assessment of the deployed environment remains a release gate.

## References

The session lifecycle review follows the need to invalidate sessions at logout described in the [OWASP session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Framework release advisories can be checked in the [Next.js maintainer security advisories](https://github.com/vercel/next.js/security/advisories).
