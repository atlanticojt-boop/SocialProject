"use client";

import { useState } from "react";

const ITEMS = [
  { name: "Announcements", text: "Important news from the company, in one place." },
  { name: "Updates", text: "See what your colleagues are working on and join the conversation." },
  { name: "Events", text: "Check upcoming company events and activities." },
  { name: "People", text: "Find coworkers and view their profiles." },
];

export default function LoginShowcase() {
  const [active, setActive] = useState(0);
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-2">
        {ITEMS.map((item, i) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-300 ${
              active === i ? "bg-lime-300 text-emerald-950" : "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 min-h-10 text-sm text-emerald-50">{ITEMS[active].text}</p>
    </div>
  );
}
