import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/auth/logout-button";
import ProfileEditor from "@/components/profile/profile-editor";

async function DashboardContent() {
  await io();

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "full_name, username, avatar_url, total_points, challenges_solved, created_at"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Failed to load learner profile:", profileError.message);
  }

  const displayName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    user.email ||
    "Learner";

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
          <h2 className="mt-2 text-2xl font-semibold">{displayName}</h2>
          <p className="mt-2 text-slate-400">{user.email}</p>
          {profile?.username && (
            <p className="mt-1 text-sm text-cyan-400">@{profile.username}</p>
          )}

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
              <p className="text-sm text-slate-400">Total points</p>
              <p className="mt-2 text-3xl font-bold">{profile?.total_points ?? 0}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
              <p className="text-sm text-slate-400">Challenges solved</p>
              <p className="mt-2 text-3xl font-bold">{profile?.challenges_solved ?? 0}</p>
            </div>
          </div>

          {profileError && (
            <p className="mt-5 text-sm text-amber-400">
              Your account is signed in, but profile details could not be loaded.
            </p>
          )}

          <div className="mt-8">
            <Link
              href="/problems"
              className="inline-flex rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Explore challenges
            </Link>
          </div>
        </section>

        <ProfileEditor
          userId={user.id}
          initialFullName={profile?.full_name ?? displayName}
          initialUsername={profile?.username ?? ""}
          initialAvatarUrl={profile?.avatar_url ?? null}
        />
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b1120] px-4 py-12 text-white">
          <div className="mx-auto max-w-5xl">
            <p className="animate-pulse text-cyan-400">
              Loading your dashboard...
            </p>
          </div>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
