"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CleanupButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/system/cleanup", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setMsg(res.ok ? `Removed ${data.removed} expired session${data.removed === 1 ? "" : "s"}.` : data.error || "Could not clean up sessions.");
      if (res.ok) router.refresh();
    } catch {
      setMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={run} disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60">
        {busy ? "Cleaning…" : "Clear expired sessions"}
      </button>
      {msg && <span role="status" className="text-sm text-slate-600">{msg}</span>}
    </div>
  );
}
