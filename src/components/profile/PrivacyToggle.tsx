"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PrivacyToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [hidden, setHidden] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hideContactInfo: next }),
      });
      if (!res.ok) throw new Error();
      setHidden(next);
      router.refresh();
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 rounded-xl bg-slate-50 p-4">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={hidden} disabled={busy} onChange={(e) => change(e.target.checked)} className="mt-1" />
        <span className="text-sm">
          <span className="font-medium text-emerald-950">Hide my email and employee ID from other employees</span>
          <span className="block text-xs text-slate-500">Admins and Developers can still see them.</span>
        </span>
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
