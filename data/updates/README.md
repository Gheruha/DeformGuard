# Update availability evidence

`licsar-availability.json` is a metadata audit, **not a displacement dataset**.
The checked-in snapshot was retrieved on 11 December 2026 and is blocked:
neither covering public frame has a recent interferogram network. Its source
receipts record URLs, retrieval times, sizes and SHA-256 checksums. Raw HTML is
kept locally under ignored `data/raw/licsar-probe/`.

Refresh with `npm run data:licsar`. Exit 2 means no eligible candidate or an
audit error; exit 0 only permits a processing trial. Every report is unapproved
for publication. A failed rerun replaces the report with a blocked status;
review changes before committing. Use `--output /tmp/licsar-availability.json`
after `--` to write elsewhere.

See [feature 011](../../docs/features/011-licsar-update.md) for the source
findings, commands, limitations and the remaining LiCSBAS processing work.

`sentinel1-availability.json` records the separate raw-SLC catalog search;
`sentinel1-trial.json` fixes the first one-pair processing request. Both remain
unapproved for publication. The prepared manifest is not a job status report;
private job state and result links are under ignored `data/raw/sentinel1/`.
`sentinel1-run.json` is the latest explicitly checked execution receipt, without
tokens, signed URLs or private logs. Its status is a snapshot, not a live feed.
See [feature 012](../../docs/features/012-sentinel-raw-update.md) before refreshing
the manifest of an active job. No file in this directory is an importable
displacement dataset.
