
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import ChallengeList from "@/components/problems/challenge-list";
import type { Challenge } from "@/types/challenge";

async function ChallengeData() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("challenges")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error("Failed to fetch challenges:", error.message);

    return (
      <main className="min-h-screen bg-[#0b1120] text-white p-8">
        <h1 className="text-2xl font-bold">
          Unable to load challenges
        </h1>
        <p className="text-slate-400 mt-3">
          Please try again later.
        </p>
      </main>
    );
  }

  const challenges: Challenge[] = data ?? [];

  return <ChallengeList challenges={challenges} />;
}

export default function ProblemsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#0b1120] text-white p-8">
          <p className="text-cyan-400 animate-pulse">
            Loading challenges...
          </p>
        </main>
      }
    >
      <ChallengeData />
    </Suspense>
  );
}
