import { redirect } from "next/navigation";
import Brand from "@/components/Brand";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/home");

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-navy-900 p-12 text-white lg:flex">
        <Brand />
        <div>
          <h1 className="text-4xl font-semibold leading-tight">
            One place for <span className="text-gold-400">everything</span> happening at Atlantic Grains.
          </h1>
          <p className="mt-4 max-w-md text-slate-300">
            Announcements, updates, events and company news, for employees, admins and developers.
          </p>
        </div>
        <p className="text-xs text-slate-400">Private network. Authorized company accounts only.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
          <div className="mb-6 lg:hidden">
            <div className="inline-block rounded-xl bg-navy-900 p-3 text-white"><Brand compact /></div>
          </div>
          <h2 className="text-2xl font-semibold text-navy-900">Welcome back</h2>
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
