# SPORTXTREME EVENTS — Production Deployment, Supabase Migration & Provisioning Guide

## 1. Prerequisites
- Node.js 18+ & npm
- A Supabase Project (PostgreSQL 15+, Auth, Realtime)
- Vercel Account (for frontend deployment)

---

## 2. Database Migration & Seed Setup (`supabase/migrations/`)

Run all SQL migrations in strict order using either the **Supabase SQL Editor** or the **Supabase CLI** (`supabase db push`):

1. `supabase/migrations/001_initial_schema.sql` — Base championship, clubs, sports, categories, athletes, teams, matches, scores, audit logs
2. `supabase/migrations/002_indexes_constraints.sql` — B-tree indexes & one-active-referee uniqueness
3. `supabase/migrations/003_access_control.sql` — Row Level Security policies across base tables
4. `supabase/migrations/004_scoring_functions.sql` — `rpc_start_match`, `rpc_pause_match`, `rpc_resume_match`, `rpc_apply_scoring_action`, `rpc_undo_last_action`, `rpc_correct_score`, `rpc_complete_match`, `rpc_reopen_match`
5. `supabase/migrations/005_realtime_configuration.sql` — `supabase_realtime` publication & `REPLICA IDENTITY FULL`
6. `supabase/migrations/006_phase3_operations.sql` — Phase 3 tables (`umpire_sport_assignments`, `umpire_category_assignments`, `knockout_brackets`, `tournament_progression`), featured flags (`is_featured`, `is_demo`), self-escalation trigger blocking `profiles.role` updates, strict sport + match `is_assigned_referee()` RLS check, and server RPCs (`rpc_advance_knockout`, `rpc_toggle_featured_match`, `rpc_assign_umpire`, `rpc_reschedule_cancel_match`)

Optionally load starter reference records (`1 championship`, `4 clubs`, `14 sports`, `venues`, sample profiles & sport assignments):
- Run `supabase/seed.sql` (contains **zero** passwords; link real Supabase Auth UUIDs after account creation).

---

## 3. Master Admin Provisioning (Never Commit Passwords)

Public self-signup is disabled on `/officials` and `/admin`. Provision the active **Master Admin**:

1. Open **Supabase Dashboard &rarr; Authentication &rarr; Users &rarr; Add User**.
2. Create your Master Admin email and strong password (check **Auto Confirm User**).
3. Copy the created User UUID (`<MASTER_ADMIN_UUID>`) and run the following SQL in Supabase SQL Editor:

```sql
INSERT INTO public.profiles (id, display_name, email, role, certified_federation, is_active)
VALUES (
  '<MASTER_ADMIN_UUID>',
  'Championship Director',
  '<YOUR_ADMIN_EMAIL>',
  'super_admin',
  'SPORTXTREME Technical Committee',
  true
)
ON CONFLICT (id) DO UPDATE
SET role = 'super_admin',
    is_active = true,
    email = EXCLUDED.email;
```

---

## 4. Provisioning Umpires / Referees

1. Create each umpire account via **Supabase Dashboard &rarr; Authentication &rarr; Users &rarr; Add User** (or Supabase Admin API from a secure backend script using your server-only `SERVICE_ROLE_KEY`).
2. Copy the created User UUID (`<UMPIRE_UUID>`) and insert their profile + sport scope:

```sql
INSERT INTO public.profiles (id, display_name, email, role, certified_federation, is_active)
VALUES (
  '<UMPIRE_UUID>',
  'Court Referee Name',
  '<UMPIRE_EMAIL>',
  'umpire',
  'State Association Certified',
  true
)
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    is_active = true;

-- Grant explicit sport permissions (e.g. badminton, squash)
INSERT INTO public.umpire_sport_assignments (official_user_id, sport_id, is_active)
VALUES ('<UMPIRE_UUID>', 'badminton', true)
ON CONFLICT (official_user_id, sport_id) DO UPDATE SET is_active = true;
```

3. Use `/admin &rarr; Matches & Brackets` (or `rpc_assign_umpire`) to assign individual fixtures to that umpire. Both Sport permission AND Match assignment are enforced at both UI and Postgres RLS layers.

---

## 5. Vercel Deployment Configuration

1. Import the repository in **Vercel**.
2. Framework Preset: **Vite** (`npm run build` &rarr; `dist/`).
3. SPA routing is handled by [`vercel.json`](../vercel.json) (`/(.*) -> /index.html`).
4. Set Public Client Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase `anon` / publishable key (**never** expose `service_role` in any `VITE_*` variable)
   - `VITE_APP_MODE` = `live`
   - `VITE_CHAMPIONSHIP_ID` = `c1000000-0000-0000-0000-000000000001` (or your UUID)

---

## 6. Temporary Umpire Access & Safe Post-Test Revocation

When provisioning a temporary umpire account for staging/UAT testing, follow these cleanup steps before production handover:

1. **Deactivate Official Access & Revoke Scopes (SQL Editor / `super_admin`):**
   ```sql
   -- Replace <TEMP_UMPIRE_UUID> with the temporary Auth user's UUID
   UPDATE public.profiles
   SET is_active = false, updated_at = timezone('utc', now())
   WHERE id = '<TEMP_UMPIRE_UUID>';

   UPDATE public.umpire_sport_assignments
   SET is_active = false
   WHERE official_user_id = '<TEMP_UMPIRE_UUID>';

   UPDATE public.umpire_category_assignments
   SET is_active = false
   WHERE official_user_id = '<TEMP_UMPIRE_UUID>';

   UPDATE public.match_assignments
   SET is_active = false
   WHERE official_user_id = '<TEMP_UMPIRE_UUID>';
   ```
2. **Delete Temporary Auth User (Optional Full Removal):**
   In **Supabase Dashboard → Authentication → Users**, locate the temporary umpire email and delete the user (cascades cleanly once any historical `match_assignments` / `audit_logs` retention requirements are satisfied; otherwise keep `is_active = false` to preserve audit log integrity).
3. **Clean Up Fictional TEST Matches (`is_demo = true`):**
   ```sql
   DELETE FROM public.matches WHERE is_demo = true;
   ```
