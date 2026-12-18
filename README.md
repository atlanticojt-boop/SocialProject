# Atlantic Connect — Atlantic Grains Inc. internal social network

Status: **Step 2 of 6 — authentication, sessions, RBAC**. The feed, announcements and dashboards come in steps 3 to 5.

## Setup (after step 1 is working)
```powershell
npm install
npm run dev
```
Open http://localhost:3000 — you will be sent to the login page.

## Demo accounts (development only)
| Role | Email | Password |
|---|---|---|
| Developer | developer@atlanticgrains.com | `Dev@Atlantic2026!` |
| Admin | admin@atlanticgrains.com | `Admin@Atlantic2026!` |
| Employee | employee@atlanticgrains.com | `Emp@Atlantic2026!` |

Each demo account must set a new password on first login. After you change it, the password above no longer works.
To restore the original demo accounts (this erases ALL data): `npx prisma migrate reset`.

## What step 2 includes
- Login / logout, no public registration
- Passwords hashed with Argon2id; 5 failed attempts lock the account for 15 minutes
- Server-side sessions: random 256-bit token in an httpOnly, SameSite=Lax cookie (Secure in production); only a SHA-256 hash is stored in the database; 7-day expiry
- Deactivated accounts and expired sessions are rejected on every request, not only at login
- Forced password change for flagged accounts; changing a password signs out the other devices
- `can(user, action, resource)` in `src/lib/permissions.ts` is the single source of truth for permissions
- `requirePermission(action)` in `src/lib/guards.ts` is what every protected API route (steps 3+) calls first
- Origin check on state-changing requests, security headers, Zod validation, activity log entries for auth events

`SESSION_SECRET` in `.env` is not used by this session design (tokens are random and stored hashed), so you can ignore it.

## Manual test checklist
1. Open `/home` while signed out → redirected to `/login`.
2. Sign in as each role → forced to `/change-password` → after saving, `/home` lists what that role can do (Developer: all Yes; Admin: no user management, no system settings, no editing others' posts; Employee: view only).
3. Enter a wrong password 5 times → "Too many failed attempts".
4. In `npm run db:studio`, set a user's `isActive` to false → their next page load sends them to `/login`, and signing in shows "account is deactivated".
5. Sign out → `/home` redirects to `/login`.
6. In Prisma Studio, `activity_logs` shows `auth.login`, `auth.login_failed`, `auth.password_changed`, `auth.logout`.

## Build order
1. Data layer ✔
2. Auth, sessions, RBAC ← you are here
3. Posts, media upload, comments, pinning, feed UI
4. Announcements, events, notifications, profiles
5. Admin and developer dashboards, user management, activity logs
6. Permission tests per role, final README
