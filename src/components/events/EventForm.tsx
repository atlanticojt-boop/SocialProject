"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fromLocalInput, toLocalInput, type EventDTO } from "@/lib/event-meta";

type Props = { event?: EventDTO; onDone?: () => void };

export default function EventForm({ event, onDone }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(event?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(event?.endsAt ?? null));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!startsAt) {
      setError("Choose a start date and time.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(event ? `/api/events/${event.id}` : "/api/events", {
        method: event ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          location,
          startsAt: fromLocalInput(startsAt),
          endsAt: fromLocalInput(endsAt),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldMsg = data.fieldErrors ? Object.values(data.fieldErrors).flat().filter(Boolean)[0] : null;
        setError((fieldMsg as string) || data.error || "Could not save the event.");
        return;
      }
      if (!event) {
        setTitle("");
        setDescription("");
        setLocation("");
        setStartsAt("");
        setEndsAt("");
      }
      onDone?.();
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-lg border border-emerald-900/15 px-3 py-2 text-sm outline-none focus:border-emerald-400";

  return (
    <form onSubmit={submit} className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="Event title" className={`${input} font-medium`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-slate-500">
          Starts
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={`${input} mt-1`} />
        </label>
        <label className="text-xs text-slate-500">
          Ends (optional)
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={`${input} mt-1`} />
        </label>
      </div>
      <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={150} placeholder="Location (optional)" className={input} />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} placeholder="Description (optional)" className={input} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !title.trim()} className="rounded-lg bg-lime-400 px-4 py-1.5 text-sm font-semibold text-emerald-950 hover:bg-lime-300 disabled:opacity-50">
          {busy ? "Saving…" : event ? "Save changes" : "Create event"}
        </button>
        {event && (
          <button type="button" onClick={onDone} className="rounded-lg border border-emerald-900/15 px-3 py-1.5 text-sm">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
