import { redirect } from "next/navigation";
import Brand from "@/components/Brand";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/home");

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 p-12 text-white lg:flex">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full border-[40px] border-lime-300/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 bottom-10 h-56 w-56 rounded-full border-[28px] border-lime-300/10" />
        <div className="relative"><Brand /></div>
        <div>
          <h1 className="relative text-4xl font-semibold leading-tight">
            One place for everything happening at Atlantic Grains.
          </h1>
          <p className="mt-4 max-w-md text-emerald-100/80">
            Announcements, updates, events and company news, for employees, admins and developers.
          </p>
        </div>
        <p className="text-xs text-emerald-100/60">Private network. Authorized company accounts only.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-emerald-900/10">
          <div className="mb-6 lg:hidden">
            <div className="inline-block rounded-xl bg-emerald-950 p-3 text-white"><Brand compact /></div>
          </div>
          <h2 className="text-2xl font-semibold text-emerald-950">Welcome back</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">Sign in with your company account.</p>
          <LoginForm />
          <p className="mt-6 text-center text-xs text-slate-500">
            No account? Accounts are created by an administrator or developer.
          </p>
        </div>
      </section>
    </main>
  );
}
