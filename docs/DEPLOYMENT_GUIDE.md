# SPORTXTREME EVENTS — Deployment & Environment Guide

**Build System:** Vite (`npm run build` → `dist/`)  
**SPA Routing:** [`vercel.json`](../vercel.json) rewrites `/(.*) -> /index.html`

---

## 1. Supabase Setup (TEST vs Production Separation)
Use **separate** Supabase projects for TEST/Staging (`ddykazgkxodaoylcygzj`) and Production. Never point the live public championship domain at a TEST project.

1. Link target Supabase project: `npx supabase link --project-ref <PROJECT_REF>`
2. Push migrations strictly in order (`001`–`009`):
   `npx supabase db push --remote`
   *(Includes `20261206000001` through `20261206000009_five_role_rbac.sql`)*
3. Seed reference catalog (`1` championship, `4` clubs, `5` venues, `14` sports, `120` categories):
   Run [`supabase/seed_catalog.sql`](../supabase/seed_catalog.sql) in Supabase Dashboard → SQL Editor (never run `supabase/seed.sql` on Production).
4. In **Supabase Dashboard → Authentication → Providers → Email**, disable **Allow new users to sign up** and enable email confirmation.
5. In **Supabase Dashboard → Authentication → URL Configuration**, add exact Vercel Production & Preview URLs (`https://<your-domain>/officials`, `https://<your-domain>/**`) to **Redirect URLs** and set **Site URL**.
6. Provision the Owner (`super_admin`), Admin (`admin`), Chief Referee (`chief_referee`), and Umpire (`umpire`) accounts via **Authentication → Users → Add user** + `public.profiles`.

---

## 2. Vercel Environment Variables (Never Commit Secrets)
Configure these build-time client variables in **Vercel Project Settings → Environment Variables** (`Preview` and `Production` scoped to their respective Supabase projects):

| Variable | Value / Guidance |
| :--- | :--- |
| `VITE_APP_MODE` | `live` |
| `VITE_SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Project `anon` / publishable key (never `service_role`) |
| `VITE_CHAMPIONSHIP_ID` | `c1000000-0000-0000-0000-000000000001` |

*(If `VITE_APP_MODE` is omitted or not `'live'`, `src/config/app-mode.ts` defaults to `'demo'`.)*

---

## 3. Staging Preview Before Production Cutover
1. Merge verified changes to the release branch and deploy a **Vercel Preview** build linked to TEST Supabase (`ddykazgkxodaoylcygzj`).
2. Complete all P0 acceptance checks (`FINAL_TEST_REPORT.md` & `CLIENT_ACCEPTANCE_CHECKLIST.md`).
3. Switch Production Vercel env vars to the Production Supabase project, trigger Production deploy with HTTPS verified, and run post-deploy smoke verification.
