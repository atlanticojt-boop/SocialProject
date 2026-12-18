import { redirect } from "next/navigation";
import { ApiError } from "./api";
import { can, type Action, type Resource } from "./permissions";
import { getCurrentUser, type SessionUser } from "./session";

// For pages and layouts: redirects instead of throwing.
export async function requirePageUser(opts: { allowPasswordChange?: boolean } = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !opts.allowPasswordChange) redirect("/change-password");
  return user;
}

// For API routes: throws ApiError (401/403) that withApi turns into JSON.
export async function requireUser(opts: { allowPasswordChange?: boolean } = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Please sign in.");
  if (user.mustChangePassword && !opts.allowPasswordChange) {
    throw new ApiError(403, "You must change your password before continuing.");
  }
  return user;
}

// Use at the top of every protected API route (steps 3+): authenticates AND checks the permission.
export async function requirePermission(action: Action, resource?: Resource): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user, action, resource)) throw new ApiError(403, "You do not have permission to do that.");
  return user;
}
