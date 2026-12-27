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

  const { data: submissions, error: submissionError } = await supabase\n    .from("submissions")\n    .select("id, submission_type, answer, status, points_awarded, created_at, challenges(title, slug)")\n    .eq("user_id", user.id)\n    .order("created_at", { ascending: false })\n    .limit(10);\n\n  const displayName =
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


        <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">Learning activity</p>
            <h2 className="mt-2 text-2xl font-bold">Recent submissions</h2>
            <p className="mt-2 text-sm text-slate-400">Your latest challenge attempts and their review status.</p>
          </div>
          {submissions && submissions.length > 0 ? (
            <div className="space-y-3">
              {submissions.map((submission) => (
                <article key={submission.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-white">{submission.challenges?.title ?? "Challenge submission"}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {submission.submission_type.toUpperCase()} · {new Date(submission.created_at).toLocaleString()}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      submission.status === "accepted"
                        ? "bg-emerald-500/10 text-emerald-300"
                        : submission.status === "rejected"
                          ? "bg-rose-500/10 text-rose-300"
                          : "bg-amber-500/10 text-amber-300"
                    }`}>
                      {submission.status}
                    </span>
                  </div>
                  {submission.status === "accepted" && (
                    <p className="mt-3 text-sm text-cyan-300">+{submission.points_awarded} points awarded</p>
                  )}
                  <p className="mt-3 line-clamp-2 whitespace-pre-wrap break-words text-sm text-slate-400">{submission.answer}</p>
                  {submission.challenges?.slug && (
                    <Link href={`/problems/${submission.challenges.slug}`} className="mt-3 inline-block text-sm text-cyan-400 hover:text-cyan-300">
                      Open challenge
                    </Link>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-sm text-slate-400">
              You haven't submitted any solutions yet. Pick a challenge and give it a try.
            </p>
          )}
          {submissionError && (
            <p className="mt-4 text-sm text-amber-400">Submission history is temporarily unavailable.</p>
          )}
        </section>
\n        <ProfileEditor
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
