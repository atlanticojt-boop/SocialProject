export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-400 text-emerald-950 shadow-md shadow-emerald-950/30" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14Z" />
          <path d="M5 19c3-5 6-8 10-10" />
        </svg>
      </div>
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-tight">Atlantic Connect</p>
        {!compact && <p className="text-xs text-emerald-100/80">Atlantic Grains Inc.</p>}
      </div>
    </div>
  );
}
