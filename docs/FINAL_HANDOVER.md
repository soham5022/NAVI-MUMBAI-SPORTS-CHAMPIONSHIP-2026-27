# SPORTXTREME EVENTS — Final Handover Overview

**Platform:** Navi Mumbai Sports Championship 2026–27  
**Management:** SPORTXTREME EVENTS (*THE PLAN BEHIND THE PLAY*)  
**Public Website URL:** `https://navi-mumbai-sports-championship-202.vercel.app/` (currently Demo build; Live Preview/Production cutover pending Vercel env vars)  
**Target Stack:** React 18, TypeScript, Vite, Tailwind CSS, Zustand, Supabase (PostgreSQL, Auth, Realtime), Vercel

---

## 1. Five-Role Access Architecture

| Level | Database Role | Default Route | Core Capabilities | Hard Restrictions |
| :--- | :--- | :--- | :--- | :--- |
| **1. Developer / Owner** | `super_admin` | `/admin` | Full system & ownership control, account/role governance, audit logs, DB recovery | Cannot be modified/deactivated by `admin` |
| **2. SPORTXTREME Admin** | `admin` | `/admin` | Players, teams, CSV import, sports/categories, matches, umpires & Head Umpires, Featured matches, brackets, results, announcements, settings | Cannot promote or alter `super_admin` accounts |
| **3. Head Umpire / Chief Referee** | `chief_referee` | `/chief-referee` | Create/schedule/reschedule matches, assign/reassign umpires, view umpire availability, monitor live matches, manage brackets, flag disputes | Cannot edit Admin settings/roles or alter scores unless separately assigned |
| **4. Umpire / Referee** | `umpire` *(or `referee`, `timekeeper`, `scorer`)* | `/officials/dashboard` | Score assigned matches only (start/pause/resume/points/undo/reasoned correction/complete & confirm winner) | Cannot create matches, assign umpires, or access `/admin` |
| **5. Public Viewer** | `anon` (no login) | `/championship` | Read-only view of Landing, Hub, Live Scores, Sports (14), Categories (120), Fixtures, Results, Brackets, Match Details & Fullscreen mode | Strictly read-only (`HTTP 401` on DB writes) |

---

## 2. Category Catalog Reconciliation (113 → 120 Categories)

- **Earlier baseline:** 14 sports, **113** event categories (`supabase/seed_catalog.sql` `cat-badm-01`–`cat-wtcri-01`).
- **Updated authoritative client addition:** **+7 Men's Lawn Tennis categories** (`cat-ten-07` through `cat-ten-13`: `Men's Singles 40+`, `Men's Singles 55+`, `Men's Open Doubles`, `Men's Doubles 90+`, `Men's Doubles 100+`, `Men's Doubles 110+`, `Men's Doubles 120+`).
- **Current verified totals:** **14 Sports / 120 Categories** across `src/data/events.ts`, `src/config/championship.ts`, `supabase/seed_catalog.sql`, Vitest integrity tests, and TEST Supabase `public.sport_events`.

---

## 3. Ownership & Access Transfer Checklist

- [ ] **GitHub Repository:** Transfer/add client team permissions on `soham5022/NAVI-MUMBAI-SPORTS-CHAMPIONSHIP-2026-27`.
- [ ] **Vercel Account:** Ensure client owns Vercel project, sets `VITE_APP_MODE=live`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CHAMPIONSHIP_ID`, and links custom domain SSL.
- [ ] **Supabase Production Project:** Create/assign dedicated Production project (separate from TEST `ddykazgkxodaoylcygzj`), apply migrations `001`–`009`, run `supabase/seed_catalog.sql`, enable daily backups/PITR, and disable public Auth signups.
- [ ] **Account Provisioning:** Provision permanent `admin` (**SPORTXTREME Admin**), `chief_referee` (**Head Umpire**), and verified `umpire` accounts; revoke temporary TEST umpire access before go-live.

---

## 4. Client-Provided Information Still Required

1. **Confirmed Official Tournament Dates** (`Dates To Be Announced` currently displayed).
2. **Official Support Contacts & Registration URL** (`BRANDING.contact` and `CHAMPIONSHIP_CONFIG.registrationUrl` are cleared pending confirmed details).
3. **Final Organizer / Partner Attribution** (`OFFICIAL_PARTNERS = []`; confirm if any partner/host club attribution is approved).
4. **Verified Athlete/Team CSV Roster & Official Rulebooks** (replace sample generated PDFs in `public/documents/` if custom PDFs exist).
5. **Final Rule Confirmations** (e.g., Pickleball rally vs side-out scoring, Turf Cricket `maxWickets`, Swimming multi-heat finals schedule).
