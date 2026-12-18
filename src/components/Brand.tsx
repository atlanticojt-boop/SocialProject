export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-navy-900 shadow">
        AC
      </div>
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-tight">Atlantic Connect</p>
        {!compact && <p className="text-xs text-slate-300">Atlantic Grains Inc.</p>}
      </div>
    </div>
  );
}
