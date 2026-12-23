export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-md shadow-emerald-950/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="h-full w-full object-contain" />
      </div>
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-tight">Atlantic Connect</p>
        {!compact && <p className="text-xs text-emerald-100/80">Atlantic Grains Inc.</p>}
      </div>
    </div>
  );
}
