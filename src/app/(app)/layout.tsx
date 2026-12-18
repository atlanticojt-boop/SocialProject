import Brand from "@/components/Brand";
import LogoutButton from "@/components/LogoutButton";
import { requirePageUser } from "@/lib/guards";
import { ROLE_LABEL } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 bg-navy-900 text-white shadow">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Brand compact />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user.fullName}</p>
              <p className="text-xs text-slate-300">{user.position ?? user.employeeId}</p>
            </div>
            <span className="rounded-full bg-gold-500/20 px-2.5 py-1 text-xs font-semibold text-gold-300">
              {ROLE_LABEL[user.role]}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
