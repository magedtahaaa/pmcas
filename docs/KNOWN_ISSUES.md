# Known issues and scope

- The recovery baseline showed pending production save controls. After dependency updates, a production response-save scenario displayed success and refreshed 80 → 60 → 80 without manual reload. The exact cause was not isolated; other forms and browsers still need regression coverage.
- This is a reconstructed working baseline. Missing Git objects and absent commit chronology prevent confirmation that it is the latest historical version.
- The original recovery test described the Next.js manual track. The Workbench now has validated CSV intake, local authentication, scoped role tests and Arabic/RTL. The manual track and Workbench still need a unified authenticated workflow. Local client signup, administrator approval and a published-report portal are implemented. Verified email ownership, direct ad-platform integrations and hosted deployment remain planned.
- Dense criterion current-state fields can appear cramped at narrower content widths. Responsive form layout needs further work.
- Only synthetic local data was exercised. Clean-machine setup, hosted deployment, complete browser coverage and spreadsheet visual QA remain outstanding.
- Regression tests cover representative scoring and CSV cases, not every audit scenario. Missing answers are excluded from score denominators and completion is reported separately. A high partial score is not proof of audit readiness.
- Daily CSV rows cannot be moved between time zones without hourly data. A source recorded in another time zone stays on its own calendar days, with a visible note, so totals near midnight can land on a neighbouring day.
- Attribution-window and credit-date checks apply to new imports. Conversion rows imported earlier with a different window remain stored as they were; reimport them if a definition mixes windows.
- CSV text that could be interpreted as a spreadsheet formula receives a tab prefix. Programmatic text consumers must account for that policy.
- MIT is adopted for original project work. GitHub private vulnerability reporting is enabled. Additional obligations for distributing bundled binaries remain release checks. The repository is a development baseline; no stable production release is claimed.

The current cross-track assessment is recorded in [readiness review](READINESS_REVIEW.md). Previously imported mixed-source conversion batches must be reimported through the corrected parser. Their historical report snapshots preserve the original values.
