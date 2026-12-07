# SPORTXTREME EVENTS — Head Umpire / Chief Referee Guide (`chief_referee`)

**Portal URL:** `/officials` → redirects automatically to `/chief-referee`

---

## 1. Role & Responsibilities
The **Head Umpire / Chief Referee** manages day-of-play fixture logistics, umpire court assignments, live match monitoring, approved knockout draws, and result dispute reporting across the tournament.

### Permitted Actions
- **Create & Schedule Matches:** Click **Create Match** to schedule matches with participants, clubs, venues, courts, dates, and an assigned umpire.
- **Fixtures, Brackets & Assignments:** Reschedule courts/times, cancel matches (`rpc_reschedule_cancel_match`), assign/reassign umpires (`rpc_assign_umpire`), and publish approved knockout brackets (`rpc_upsert_knockout_bracket`).
- **Umpire Availability:** Open the **Umpire Availability** tab to see all active officials, assigned sports, active match counts, and `On Court (Live)` vs `Available` status.
- **Live Matches Monitor:** Track all simultaneous live matches across courts in one view.
- **Review Results & Report Disputes:** Inspect completed match summaries and submit formal **Flag Dispute for Admin** reports (`rpc_report_match_dispute`), tagging `requires_admin_review = true` with an audit log entry.

### Security Boundaries
- Cannot access `/admin` settings, Championship branding, Sports/Category rule configuration, Featured Match slots, or Admin/Owner account provisioning.
- Cannot directly alter match scores on `/officials/matches/:matchId` unless separately assigned both the sport permission and that specific match.
