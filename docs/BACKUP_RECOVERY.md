# SPORTXTREME EVENTS — Backup, Recovery & Error Handling

---

## 1. Automated & Scheduled Database Backups
- **Supabase Managed Backups:** Enable **Daily Backups** and **Point-in-Time Recovery (PITR)** on the Production Supabase project during tournament week so any accidental deletion or bad import can be restored to the exact minute.
- **Pre-Event & Daily Manual Snapshots:** Export schema + data before Day 1 and after each session using `pg_dump` or Supabase Dashboard backups (keep backup files off Git repositories).
- **CSV Result Backups:** After each round/session, Master Admin clicks **Export CSV** in `/admin → Results & Audit Logs` to store local spreadsheet backups of all verified match results.

---

## 2. Operational Error Recovery Procedures
| Scenario | Recovery Action |
| :--- | :--- |
| **Confirmed Match Needs Correction** | Master Admin or SPORTXTREME Admin uses `/admin → Results & Audit Logs` **Override Result** (`rpc_correct_match_result`) or **Reopen Match** (`rpc_reopen_match`) with a mandatory audit reason. Downstream bracket advancement is automatically flagged `requires_admin_review` if affected. |
| **Live Database Connection Error Screen** | Application never falls back silently to Demo data in Live Mode. Verify Supabase project health, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and RLS/grants, then click **Retry PostgreSQL Connection**. |
| **Deactivating Compromised or Temporary Official** | In `/admin → Umpire Management`, click **Deactivate** (`rpc_toggle_official_active`) or run SQL setting `profiles.is_active = false` + `umpire_sport_assignments.is_active = false` + `match_assignments.is_active = false`. |
| **Accidental Match Cancellation** | Use **Reschedule** (`rpc_reschedule_cancel_match` with `p_action = 'reschedule'`) to restore a cancelled fixture to `scheduled` with updated timestamp/court. |
