import { redirect } from "next/navigation";
import Brand from "@/components/Brand";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

const HIGHLIGHTS = ["Announcements", "Updates", "Events", "People"];

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/home");

  return (
    <main className="relative min-h-screen overflow-hidden bg-emerald-950">
      {/* Plant photo. Kept as a plain CSS background so the sky and the logo stay visible. */}
      <div aria-hidden="true" className="fixed inset-0 bg-cover bg-[position:20%_top] lg:bg-top" style={{ backgroundImage: "url(/login-bg.jpg)" }} />
      {/* Dark only at the bottom, where the text sits, so the bright sky and logo are not dimmed. */}
      <div aria-hidden="true" className="fixed inset-0 bg-gradient-to-t from-emerald-950/85 via-emerald-950/20 to-transparent" />

      <div className="relative mx-auto grid min-h-screen max-w-7xl gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:px-12 lg:py-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <section className="hidden max-w-lg text-white lg:mt-auto lg:block lg:pb-10">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight drop-shadow-md xl:text-4xl">
            One place for everything happening at Atlantic Grains.
          </h1>
          <p className="mt-4 max-w-md text-base text-emerald-50/90 drop-shadow">
            Announcements, updates, events and company news, for employees, admins and developers.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2 [@media(max-height:700px)]:hidden">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur">
                {h}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-emerald-100/70 [@media(max-height:700px)]:hidden">Private network. Authorized company accounts only.</p>
        </section>

        <section className="flex items-center justify-center lg:justify-end lg:self-center">
          <div className="w-full max-w-md rounded-3xl bg-white/90 p-8 shadow-2xl [@media(max-height:720px)]:p-6 shadow-emerald-950/40 ring-1 ring-white/60 backdrop-blur-md">
            <div className="mb-5 inline-block rounded-xl bg-gradient-to-r from-emerald-950 to-emerald-800 p-3 text-white shadow-md">
              <Brand compact />
            </div>
            <h2 className="text-2xl font-semibold text-emerald-950">Welcome back</h2>
            <p className="mb-6 mt-1 text-sm text-slate-600">Sign in with your company account.</p>
            <LoginForm />
            <p className="mt-6 text-center text-xs text-slate-500">
              No account? Accounts are created by an administrator or developer.
            </p>
            <p className="mt-3 text-center text-xs text-slate-400 lg:hidden">Private network. Authorized company accounts only.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
