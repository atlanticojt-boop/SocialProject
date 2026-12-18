import ChangePasswordForm from "@/components/ChangePasswordForm";
import { requirePageUser } from "@/lib/guards";

export default async function ChangePasswordPage() {
  const user = await requirePageUser({ allowPasswordChange: true });

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-emerald-900/10">
        <h1 className="text-2xl font-semibold text-emerald-950">Set a new password</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">
          {user.mustChangePassword
            ? "For your security, you must choose a new password before continuing."
            : "Choose a new password for your account."}
        </p>
        <ChangePasswordForm />
      </div>
    </main>
  );
}
