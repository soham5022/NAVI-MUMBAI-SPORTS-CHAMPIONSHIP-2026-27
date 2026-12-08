# SPORTXTREME EVENTS — Admin User Guide (`admin` & `super_admin`)

**Portal URL:** `/officials` → redirects automatically to `/admin`

---

## 1. Signing In & Role Security
- Navigate to `/officials` and sign in using your provisioned email and password (public self-registration is disabled).
- **`super_admin` (Developer / Owner):** Full governance including owner account management and audit recovery.
- **`admin` (SPORTXTREME Admin):** Complete championship operations; cannot create, promote, or deactivate `super_admin` accounts.

## 2. Core Operations in `/admin`
- **Create Match (`+ Create Match` button):** Select Sport (14), Category (120), Participant 1 & 2 names and club affiliations, Venue, Court/Pitch, Date/Time, Round, and an active Umpire (`profiles` UUID). Optionally check **Feature match in LIVE NOW spotlight**.
- **Featured Live Matches:** Promote active matches into Priority 1..N spotlight slots (`rpc_set_featured_match`), reorder up/down, set Primary match, or configure max featured slots (`1`–`10`). Completed matches are automatically removed from Featured slots.
- **Matches & Brackets:** Generate Seeded/Random/Manual knockout brackets (`rpc_upsert_knockout_bracket`), reschedule or cancel fixtures (`rpc_reschedule_cancel_match`), and assign/reassign umpires (`rpc_assign_umpire`).
- **Sports & Categories:** Enable/disable sports/categories (`rpc_toggle_sport_or_event_status`) and configure category scoring rules (`rpc_update_event_rules`).
- **Players, Teams & CSV Import:** Add/edit players, group doubles pairs or team squads, and upload CSV registration sheets validated against the 120 categories and 4 clubs.
- **Umpire & Head Umpire Management:**
  1. Create the official user in **Supabase Dashboard → Authentication → Users → Add user** (check **Auto Confirm User**) and copy their **User UID**.
  2. In `/admin → Umpire Management`, paste the **Auth UUID**, Name, Email, Role (`umpire`, `chief_referee`, or `admin`), Federation, and select authorized Sports → click **Provision Official**.
- **Results, Corrections & CSV Export:** Resolve knockout draw tie-breaks (`rpc_resolve_knockout_tiebreak`), record walkovers, apply audited score/result overrides (mandatory audit reason), and click **Export CSV** on Verified Results to download a spreadsheet backup.
- **Settings & Announcements:** Update championship title, dates, registration link, rule books, and public announcements.
- **Audit Logs:** Review append-only `audit_logs` records for all match creations, score corrections, bracket updates, and account changes.
