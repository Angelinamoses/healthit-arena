
import { challenges } from "@/data/challenges";
import { notFound } from "next/navigation";

export default async function ChallengePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const challenge = challenges.find(
    (item) => item.slug === slug
  );

  if (!challenge) notFound();

  return (
    <main className="min-h-screen bg-[#0b1120] text-white p-8">
      <div className="max-w-4xl mx-auto">
        <a href="/problems" className="text-cyan-400 text-sm">
          ← Back to challenges
        </a>

        <div className="mt-10">
          <p className="text-cyan-400 mb-4">
            {challenge.category}
          </p>

          <h1 className="text-4xl font-bold mb-5">
            {challenge.title}
          </h1>

          <div className="flex gap-3 mb-8 text-sm text-slate-400">
            <span>{challenge.difficulty}</span>
            <span>•</span>
            <span>{challenge.points} points</span>
          </div>

          <section className="bg-[#151e30] border border-slate-800
            rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-4">
              Problem Description
            </h2>

            <p className="text-slate-300 leading-7">
              {challenge.description}
            </p>

            <div className="mt-8 border-t border-slate-700 pt-6">
              <p className="text-slate-400 text-sm">
                Challenge workspace coming next.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
