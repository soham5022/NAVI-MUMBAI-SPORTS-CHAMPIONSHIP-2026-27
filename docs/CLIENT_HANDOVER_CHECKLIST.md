# SPORTXTREME EVENTS — Client Handover Checklist

**Platform:** Navi Mumbai Sports Championship 2026–27  
**Managed By:** SPORTXTREME EVENTS (*THE PLAN BEHIND THE PLAY*)

Legend: `[Available Live]` | `[Available Locally]` | `[Partially Complete]` | `[Outstanding]`

---

## 1. Access & Ownership

| Item | Current Status | Notes / Action Needed |
| :--- | :--- | :--- |
| **Website Production URL** | `[Partially Complete]` | `https://navi-mumbai-sports-championship-202.vercel.app/` serves old Demo commit; requires updated Live deploy and optional custom domain (`events.sportxtreme...`) |
| **Vercel Project Ownership** | `[Outstanding]` | Verify client / team Vercel organization access and ensure Production env vars (`VITE_APP_MODE=live`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) are owned by client account |
| **GitHub Repository Access** | `[Partially Complete]` | Local repo has 40+ uncommitted files; commit clean state, verify branch protection, and add client collaborator/admin permissions |
| **Supabase Project Ownership** | `[Partially Complete]` | Dedicated TEST project (`ddykazgkxodaoylcygzj`) exists, but CLI auth (`SUPABASE_ACCESS_TOKEN`) / Dashboard admin ownership transfer and dedicated Production project creation remain |
| **Master Admin Account** | `[Outstanding]` | Zero real `super_admin` Auth users provisioned in Supabase Auth (`auth.users` + `public.profiles`) |
| **Umpire Account Provisioning** | `[Partially Complete]` | `AdminUmpiresPanel.tsx` + `rpc_provision_official` ready; needs Supabase Auth accounts created & assigned before Day 1 |
| **Hosting / Custom Domain SSL** | `[Outstanding]` | Confirm whether Vercel subdomain suffices or client DNS (`CNAME`/Apex) needs linking |

---

## 2. Documentation & Operational Guides

| Item | Current Status | Notes / Action Needed |
| :--- | :--- | :--- |
| **Master Admin Usage Guide** | `[Outstanding]` | Write non-technical Admin SOP covering match creation, CSV athlete upload, Featured slot control, bracket generation, walkovers/overrides, and CSV export |
| **Umpire Pitch-Side Scoring Guide** | `[Outstanding]` | Write concise mobile scoring quick-start (login, start/pause, undo, mandatory reason correction, finalize, offline recovery) |
| **Website Architecture Overview** | `[Available Locally]` | Captured across [FINAL_PROJECT_AUDIT.md](./FINAL_PROJECT_AUDIT.md) and codebase structure (`src/features/`, `src/services/`, `src/store/`) |
| **Database Schema & RPC Documentation** | `[Partially Complete]` | Updated in [supabase/README.md](../supabase/README.md); root `README.md` and `docs/DEPLOYMENT_AND_PROVISIONING.md` are **stale** (reference old `001`–`006` filenames) |
| **Deployment Instructions** | `[Partially Complete]` | Must update `docs/DEPLOYMENT_AND_PROVISIONING.md` with migrations `001`–`008`, `seed_catalog.sql`, and Vercel `VITE_APP_MODE=live` instructions |
| **Environment Variable Reference** | `[Available Locally]` | Verified in `.env.example` and [supabase/README.md](../supabase/README.md) (`VITE_APP_MODE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CHAMPIONSHIP_ID`) |
| **Backup & Recovery Procedure** | `[Outstanding]` | Must establish Supabase daily snapshots / PITR confirmation and document SQL recovery + CSV export backup workflow |
| **Troubleshooting Guide** | `[Outstanding]` | Add operator playbook for live DB connection error screens, Umpire UUID provisioning mistakes, Realtime reconnect states, and accidental match reopen/override recovery |

---

## 3. Tournament Configuration Package (Client Inputs Required)

| Item | Current Status | Notes / Action Needed |
| :--- | :--- | :--- |
| **Confirmed Championship Title** | `[Available Locally]` | `NAVI MUMBAI SPORTS CHAMPIONSHIP 2026–27` (configurable in `AdminSettingsPanel` & `championship` table); confirm final organizer text cleanup |
| **Official Event Dates** | `[Outstanding]` | Scrubbed to `Dates To Be Announced` — obtain exact start/end dates & daily schedule |
| **Final 14 Sports & 113 Categories** | `[Available Locally]` | Verified complete 14 sports & 113 event categories (`src/data/sports.ts`, `src/data/events.ts`, `supabase/seed_catalog.sql`) |
| **Official Sport Rules** | `[Partially Complete]` | 15 sample PDFs generated (`public/documents/`) & rule defaults configured; obtain client sign-off on exact overs, wickets, set targets, tie-breaks (e.g., Pickleball rally vs side-out) & replacement official PDFs |
| **Confirmed Venues** | `[Partially Complete]` | 5 starter Navi Mumbai venues seeded in `seed_catalog.sql`; confirm court counts and exact venue addresses |
| **Participant Registrations** | `[Outstanding]` | Real club rosters, athlete names, doubles pairs & team squads awaited for CSV import |
| **Umpire Assignments** | `[Outstanding]` | Final referee roster and sport/match assignments awaited |
| **Actual Fixtures & Knockout Draws** | `[Outstanding]` | Only fictional Demo fixtures exist locally; real seeding/draws must be generated once participants lock |
| **Verified Sponsor / Partner Details** | `[Outstanding]` | Fabricated sponsors removed (`OFFICIAL_PARTNERS = []`); add verified sponsors only if supplied by client |
| **Public Contact Information** | `[Outstanding]` | Placeholder phone/emails cleared; collect real tournament secretariat phone, support email, and venue reporting desk details |

---

## 4. Final Delivery Acceptance Gates

| Deliverable Gate | Current Status | Release Condition |
| :--- | :--- | :--- |
| **Tested Public Website** | `[Partially Complete]` | Local Demo/Live UI passes build & Playwright; requires P0-4 Demo bracket gating + live Vercel deploy check |
| **Secure Admin Dashboard** | `[Partially Complete]` | All panels wired locally; requires remote DB push, Master Admin Auth test, and `P1-1` organizer cleanup |
| **Secure Umpire Portal** | `[Partially Complete]` | Portal + RLS SQL written; requires remote DB Auth/RLS verification across separate accounts |
| **Working Live Scores** | `[Partially Complete]` | 14 sport engines built & unit tested; live DB score writes **BLOCKED** until migrations `003`–`008` apply |
| **Persistent Database** | `[Outstanding]` | Remote Supabase TEST DB rejects queries (`401`) and misses `006`–`008` tables (`404`) |
| **Working Knockout Progression** | `[Partially Complete]` | Engine verified locally (`8/8` tests pass); Postgres `knockout_brackets` persistence missing remotely |
| **Verified Responsive Layouts** | `[Available Locally]` | `overflowPx: 0` verified across `375×812` & `1280×800`; re-verify on deployed Vercel domain |
| **Production Environment Config** | `[Outstanding]` | Must switch Vercel from Demo build to `VITE_APP_MODE=live` connected to seeded Supabase project |
| **Client Acceptance Testing (UAT)** | `[Outstanding]` | Schedule live dry-run rehearsal with client Admin + Umpires scoring across 2+ mobile devices |
| **Handover Documentation Pack** | `[Partially Complete]` | Technical audit docs created; Admin/Umpire user SOPs & backup runbook still outstanding |
