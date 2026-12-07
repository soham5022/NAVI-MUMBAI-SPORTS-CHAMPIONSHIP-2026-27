# SPORTXTREME EVENTS — Umpire / Referee Scoring Guide (`umpire`)

**Portal URL:** `/officials` → redirects automatically to `/officials/dashboard`

---

## 1. Login & Match Access
- Sign in at `/officials` using your assigned email and password.
- Your dashboard displays **only** matches explicitly assigned to your account within your authorized sports/categories. Attempting to open or score an unassigned match is blocked at both the UI and PostgreSQL RLS layers.

## 2. Live Match Scoring Workflow
1. Open an assigned match from **Upcoming** or **Live** tabs.
2. Tap **Start Match** (`rpc_start_match`) when play begins.
3. Record sport-specific events (`+1 Point`, `+1 Goal`, `Ball Delivery`, `End Frame`, `Finish Time`, `Record Score`) using large mobile touch pads.
4. Use **Pause / Resume** for medical timeouts or court intervals.
5. Tap **Undo** to revert the last scoring action cleanly (logged to append-only `score_events`).
6. Tap **Correct Score / Result** if a past entry requires manual adjustment — a **mandatory audit reason** (minimum 5 characters) is required and saved permanently.
7. When the match concludes, tap **Complete & Advance** → verify winner and score summary in the confirmation modal → confirm (`rpc_complete_match`). Knockouts automatically advance the winner to the next bracket slot (unless a Chess/Football/Carrom draw requires Organizer tie-break approval).

## 3. Error & Network Recovery
- If mobile Wi-Fi/4G drops, the top bar displays an **Offline / Reconnecting** warning.
- Do **not** close the browser; wait for connectivity to restore and refresh if prompted so live PostgreSQL state reconciles with the server version (`score_version`).
- If you see `CONFLICT` / version mismatch, refresh the page to pull the latest server score before retrying.
