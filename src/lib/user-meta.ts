// Plain types and constants shared by server and client code. No runtime Prisma import here.
export const ROLE_OPTIONS = ["DEVELOPER", "ADMIN", "EMPLOYEE"] as const;
export type RoleOption = (typeof ROLE_OPTIONS)[number];

export type UserDTO = {
  id: string;
  employeeId: string;
  email: string;
  fullName: string;
  position: string | null;
  departmentId: number | null;
  departmentName: string | null;
  role: RoleOption;
  isActive: boolean;
  lockedUntil: string | null;
  lastLoginAt: string | null;
};

export type DepartmentOption = { id: number; name: string };

// Readable names for activity-log actions. Unknown actions fall back to the raw key.
export const ACTION_LABEL: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.login_failed": "Failed sign-in",
  "auth.login_blocked": "Sign-in blocked (locked)",
  "auth.login_inactive": "Sign-in on deactivated account",
  "auth.account_locked": "Account locked",
  "auth.password_changed": "Changed password",
  "post.create": "Created a post",
  "post.update": "Edited a post",
  "post.delete": "Deleted a post",
  "post.approve": "Approved a post",
  "post.reject": "Rejected a post",
  "post.pin": "Pinned an announcement",
  "post.unpin": "Unpinned an announcement",
  "comment.create": "Added a comment",
  "comment.delete": "Deleted a comment",
  "event.create": "Created an event",
  "event.update": "Edited an event",
  "event.delete": "Deleted an event",
  "profile.update": "Updated privacy setting",
  "user.create": "Created an account",
  "user.update": "Edited an account",
  "user.deactivate": "Deactivated an account",
  "user.reactivate": "Reactivated an account",
  "user.unlock": "Unlocked an account",
  "user.reset_password": "Reset a password",
  "system.cleanup_sessions": "Cleared expired sessions",
};

export const actionLabel = (action: string) => ACTION_LABEL[action] ?? action;
