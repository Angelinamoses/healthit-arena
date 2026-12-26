import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/auth/logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : user.email ?? "Learner";

  return (
    <main className="min-h-screen bg-[#0b1120] px-4 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
              HealthIT Arena
            </p>
            <h1 className="mt-2 text-3xl font-bold">Your dashboard</h1>
          </div>
          <LogoutButton />
        </header>

        <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <p className="text-sm text-slate-400">Welcome back</p>
          <h2 className="mt-2 text-2xl font-semibold">{fullName}</h2>
          <p className="mt-2 text-slate-400">{user.email}</p>
          <p className="mt-6 text-slate-300">
            Your HealthIT Arena account is active. Your learning progress and challenge
            statistics will appear here as we build them.
          </p>
        </section>
      </div>
    </main>
  );
}
