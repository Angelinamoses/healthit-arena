
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import type { Challenge } from "@/types/challenge";
import ChallengeSubmissionForm from "@/components/problems/challenge-submission-form";

// Fetch the challenge using its URL slug.
async function ChallengeData({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("challenges")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    if (error) {
      console.error("Failed to fetch challenge:", error.message);
    }

    notFound();
  }

  const challenge: Challenge = data;

  return (
    <main className="min-h-screen bg-[#0b1120] text-white p-8">
      <div className="max-w-4xl mx-auto">
        <p className="text-cyan-400 text-sm mb-3">
          {challenge.category}
        </p>

        <h1 className="text-3xl font-bold mb-4">
          {challenge.title}
        </h1>

        <div className="flex gap-3 mb-6">
          <span className="text-sm text-slate-300">
            {challenge.difficulty}
          </span>

          <span className="text-sm text-slate-300">
            {challenge.points} points
          </span>
        </div>

        <p className="text-slate-300 leading-7">
          {challenge.description}
        </p>

        <ChallengeSubmissionForm
          challengeId={challenge.id}
          challengeSlug={challenge.slug}
        />
      </div>
    </main>
  );
}

export default function ChallengePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b1120] text-white p-8">
          <p className="text-cyan-400 animate-pulse">
            Loading challenge...
          </p>
        </main>
      }
    >
      <ChallengeData params={params} />
    </Suspense>
  );
}
