# Atlantic Connect — Atlantic Grains Inc. internal social network

Status: **Step 3 of 6 — posts, uploads, comments, pinning and the feed UI**. Events and notifications, dashboards and tests follow.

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

## What step 3A adds
- `/home` is now the news feed: left sidebar (feed, announcements, updates, categories), centre feed with composer, right column (pinned announcements, upcoming events, recent updates). The old role checklist moved to `/access`.
- Posts, announcements and updates with categories (General, HR, Operations, Events, Reminders, Emergency). Developer and Admin can create; Employee sees a read-only feed.
- Photo and video upload: JPG, PNG, GIF, WebP (up to 8 MB) and MP4, WebM (up to 50 MB), max 4 files per post. The real file type is checked from the file's bytes, files get random names and are stored in `storage/uploads` (outside `public`), and are served only to signed-in users through `/api/media/:id`.
- Edit and delete follow `can()`: Developer any post, Admin own posts only. Delete is a soft delete and removes the uploaded files.
- Every action is checked on the server in the API routes, not only hidden in the UI.

### Manual test checklist (3A)
1. Developer: publish a plain post, an announcement (needs a title) and an update; attach a photo and a short MP4.
2. Filter by category and by Announcements / Updates in the sidebar.
3. Admin: publish a post; open Edit/Delete on a Developer's post. The menu must not show for it, and `PATCH/DELETE /api/posts/:id` must return 403.
4. Employee: no composer, no Edit/Delete menu; can see everything.
5. Try to upload a renamed `.exe` as `.png` (rejected) and a 60 MB video (rejected).
6. Signed out, open a media URL such as `/api/media/xxxx`: 401. Delete a post: its media URL returns 404.
7. Load more: publish 11+ posts and press "Load more".

## What step 3B adds
- Comments: everyone can read them; only Developer and Admin can write them. Developer and Admin can delete any comment (soft delete, kept for moderation). Click the "💬 N comments" button on a post to open them.
- Pinning: Developer and Admin can pin or unpin an **announcement** from the post's ••• menu. Pinned announcements appear in a Pinned section at the top of the unfiltered feed and in the right column.
- New API routes: `GET/POST /api/posts/:id/comments`, `DELETE /api/comments/:id`, `POST /api/posts/:id/pin`. Each calls `requirePermission()` first.

### Manual test checklist (3B)
1. Developer: open a post's comments, write a comment, delete it. The count updates.
2. Admin: comment on a post and delete someone else's comment (allowed).
3. Employee: open comments. You can read them, there is no comment box, and `POST /api/posts/:id/comments` returns 403.
4. Developer: pin an announcement via ••• then "Pin to top". It moves to the Pinned section and shows in the right column. Unpin it and it returns to the normal feed.
5. Try to pin a normal post: no Pin option appears (announcements only).
6. In Prisma Studio, `activity_logs` shows `comment.create`, `comment.delete`, `post.pin`, `post.unpin`.

## Build order
1. Data layer ✔
2. Auth, sessions, RBAC ✔
3. Posts, media upload, comments, pinning, feed UI ✔
4. Announcements, events, notifications, profiles ← next
5. Admin and developer dashboards, user management, activity logs
6. Permission tests per role, final README
