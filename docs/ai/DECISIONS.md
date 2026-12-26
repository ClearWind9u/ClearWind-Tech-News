# Decisions (append-only)
Rule: never edit or delete a row; supersede it with a new row.

| ID | Date | Decision | Why | Cost if wrong | By |
|---|---|---|---|---|---|
| D-001 | 2026-12-07 | D-001 Merge/remove secondary features: drop month/readTime/hot filters; Tech Radar -> tag chip row; audio banner -> single Listen action | user choice: feed was 6 blocks deep with 9 filters for 250 articles; month archive is fake (250-article window) | - | agent |
| D-002 | 2026-12-07 | D-002 Production deploys weekly: delete auto_sync_develop_to_main.yml, keep weekly merge with build check | user choice; auto-sync force-pushed main on every push, contradicting INVARIANTS | - | agent |
| D-003 | 2026-12-07 | D-003 Upgrade Next 14.2.35 -> 15.5.29 (not 16), keep React 18 | 15.5.29 is above every advisory range in npm audit incl. 3 critical RCE; peer deps allow React 18; far fewer breaking changes than 16 | - | agent |
