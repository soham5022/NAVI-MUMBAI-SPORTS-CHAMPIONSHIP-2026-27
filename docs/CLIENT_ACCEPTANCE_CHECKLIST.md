# SPORTXTREME EVENTS — Client Acceptance Checklist

Sign off each gate before promoting the platform from Staging/TEST to live Championship Production:

- [x] **Database Schema & Migrations (`001`–`009`)**: Verified clean on TEST project `ddykazgkxodaoylcygzj`.
- [x] **14 Sports & 120 Categories**: Verified parity across frontend catalog, `seed_catalog.sql`, and TEST `sport_events` table.
- [x] **5-Role Access Architecture**: `super_admin`, `admin`, `chief_referee`, `umpire`, and `anon` implemented across SQL RLS, RPCs, and React routes.
- [x] **Live Mode Isolation**: Demo bracket generation, Demo official IDs (`off-1`), and Live `localStorage` auth caching eliminated from Live Mode.
- [x] **UI Branding & Mobile Layout**: Approved dark-red `X` landing preserved, zero club logos, club names under competitors, zero mobile horizontal overflow.
- [x] **Handover Documentation Pack**: Admin, Chief Referee, Umpire, Deployment, Backup/Recovery, Test, and Handover docs complete.
- [ ] **Vercel Preview Environment & Deploy**: Set `VITE_APP_MODE=live` + TEST Supabase keys in Vercel Preview settings and verify live Preview URL.
- [ ] **Account Provisioning & Multi-Browser UAT**: Provision `admin` & `chief_referee` Auth accounts and run end-to-end Admin → Chief Referee → Umpire → Public Viewer Realtime rehearsal.
- [ ] **Official Client Data Loaded**: Confirm tournament dates, contacts, sponsors, official rulebooks, real club/athlete CSV imports, and fixture draws.
- [ ] **Production Supabase & Domain Cutover**: Separate Production Supabase project migrated/seeded, daily backups/PITR enabled, Vercel Production env configured, and temporary TEST umpire revoked.
