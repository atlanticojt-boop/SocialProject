import type { SessionUser } from "./session";

// Email and employee ID are hidden from other employees when the owner turned on "hide contact info".
// The owner, Developers and Admins always see them.
export function canSeeContact(viewer: SessionUser, target: { id: string; hideContactInfo: boolean }) {
  return viewer.id === target.id || viewer.role === "DEVELOPER" || viewer.role === "ADMIN" || !target.hideContactInfo;
}
