import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/home");

  return (
    <main className="relative min-h-screen overflow-hidden bg-emerald-900">
      <div aria-hidden="true" className="fixed inset-0 bg-cover bg-bottom" style={{ backgroundImage: "url(/login-hero.jpg)" }} />

      {/* Dark green tint behind the headline so the white text stays readable. */}
      <div aria-hidden="true" className="fixed inset-0 bg-gradient-to-b from-emerald-950/65 via-emerald-950/30 to-transparent lg:bg-gradient-to-r lg:from-emerald-950/75 lg:via-emerald-950/35" />

      <div className="relative mx-auto grid min-h-screen max-w-7xl content-center items-center gap-8 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-16 lg:px-12">
        <section className="text-center text-white [text-shadow:0_2px_12px_rgb(2_40_80/0.7)]">
          <h1 className="text-3xl font-bold leading-tight xl:text-5xl">
            One place for everything happening at <span className="text-lime-300">Atlantic Grains.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-base font-medium xl:text-lg">
            Announcements, updates, events and company news for employees, admins and developers.
          </p>
        </section>

        <section className="mx-auto w-full max-w-md rounded-3xl bg-white/90 p-7 shadow-2xl ring-1 ring-white/60 backdrop-blur-md sm:p-8">
          <div className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={72} height={72} />
            <p className="text-lg font-bold tracking-tight text-emerald-900">Atlantic Connect</p>
          </div>
          <h2 className="mt-4 text-center text-3xl font-bold text-emerald-950">Welcome back</h2>
          <p className="mb-5 mt-1 text-center text-sm text-emerald-900/70">Sign in with your company account.</p>
          <LoginForm />
          <p className="mt-5 text-center text-xs text-emerald-900/70">
            No account? Accounts are created by an administrator or developer.
          </p>
        </section>
      </div>
    </main>
  );
}
