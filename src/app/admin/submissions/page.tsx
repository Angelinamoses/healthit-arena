import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SubmissionReviewActions from "@/components/admin/submission-review-actions";
import RefreshButton from "@/components/admin/refresh-button";

async function AdminSubmissionsContent() {
  await io();

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_current_user_admin");

  if (adminError || !isAdmin) redirect("/dashboard");

  const { data: submissions, error } = await supabase
    .from("submissions")
    .select("id, user_id, challenge_id, submission_type, answer, status, points_awarded, created_at, challenges(title, slug)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  return (
    <main className="min-h-screen bg-[#0b1120] px-4 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">HealthIT Arena / Administration</p>
            <h1 className="mt-2 text-3xl font-bold">Submission review</h1>
            <p className="mt-2 text-sm text-slate-400">Review learner answers and record a decision.</p>
          </div>
          <RefreshButton />
        </header>

        {error ? (
          <p className="mt-8 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300">
            Could not load submissions: {error.message}
          </p>
        ) : !submissions || submissions.length === 0 ? (
          <p className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-400">
            There are no pending submissions right now.
          </p>
        ) : (
          <div className="mt-8 space-y-5">
            {submissions.map((submission) => (
              <article key={submission.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{submission.challenges?.title ?? `Challenge #${submission.challenge_id}`}</h2>
                    <p className="mt-2 text-xs text-slate-500">
                      Learner ID: {submission.user_id}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {submission.submission_type.toUpperCase()} · Submitted {new Date(submission.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">Pending</span>
                </div>

                <pre className="mt-5 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm text-slate-200">
                  {submission.answer}
                </pre>

                <SubmissionReviewActions
                  submissionId={submission.id}
                  onReviewed={() => window.location.reload()}
                />
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#0b1120] p-8 text-cyan-400">Loading review queue...</main>}>
      <AdminSubmissionsContent />
    </Suspense>
  );
}
