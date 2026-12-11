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
