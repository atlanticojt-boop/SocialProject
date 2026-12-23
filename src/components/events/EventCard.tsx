"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatWhen } from "@/lib/post-meta";
import type { EventDTO } from "@/lib/event-meta";
import EventForm from "./EventForm";

export default function EventCard({ event, past = false }: { event: EventDTO; past?: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  async function remove() {
    if (!window.confirm("Delete this event?")) return;
    const res = await fetch(`/api/events/${event.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else window.alert((await res.json().catch(() => ({}))).error || "Could not delete the event.");
  }

  if (editing) {
    return (
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/10">
        <EventForm event={event} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <article id={`event-${event.id}`} className={`scroll-mt-24 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/10 ${past ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-emerald-950">{event.title}</h3>
          <p className="mt-0.5 text-sm text-slate-600" suppressHydrationWarning>
            🗓️ {formatWhen(event.startsAt)}
            {event.endsAt ? ` – ${formatWhen(event.endsAt)}` : ""}
          </p>
          {event.location && <p className="text-sm text-slate-600">📍 {event.location}</p>}
        </div>
        {(event.canEdit || event.canDelete) && (
          <div className="flex shrink-0 gap-1 text-sm">
            {event.canEdit && (
              <button onClick={() => setEditing(true)} className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">Edit</button>
            )}
            {event.canDelete && (
              <button onClick={remove} className="rounded-lg px-2 py-1 text-red-600 hover:bg-red-50">Delete</button>
            )}
          </div>
        )}
      </div>
      {event.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{event.description}</p>}
      <p className="mt-2 text-xs text-slate-400">Posted by {event.createdBy.fullName}</p>
    </article>
  );
}
