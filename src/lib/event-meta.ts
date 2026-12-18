// Shared by server and client code. No runtime Prisma import here.
export type EventDTO = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string | null;
  createdBy: { id: string; fullName: string };
  canEdit: boolean;
  canDelete: boolean;
};

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in the browser's local time.
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}
