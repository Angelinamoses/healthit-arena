
"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";
import type { Challenge } from "@/types/challenge";

export default function ChallengeList({
  challenges,
}: {
  challenges: Challenge[];
}) {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("All");

  const filteredChallenges = useMemo(() => {
    return challenges.filter((challenge) => {
      const matchesSearch =
        challenge.title.toLowerCase().includes(search.toLowerCase()) ||
        challenge.category.toLowerCase().includes(search.toLowerCase());

      const matchesDifficulty =
        difficulty === "All" || challenge.difficulty === difficulty;

      return matchesSearch && matchesDifficulty;
    });
  }, [challenges, search, difficulty]);

  return (
    <main className="min-h-screen bg-[#0b1120] text-white px-6 py-12">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <p className="text-cyan-400 text-sm font-semibold mb-3">
            HEALTHIT ARENA / EXPLORE
          </p>
          <h1 className="text-4xl font-bold mb-3">
            Challenge Library
          </h1>
          <p className="text-slate-400">
            Build practical skills in healthcare technology.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex items-center gap-3 bg-[#151e30] border border-slate-700 rounded-xl px-4 py-3 flex-1">
            <Search size={19} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search challenges..."
              className="bg-transparent outline-none w-full text-sm"
            />
          </div>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="bg-[#151e30] border border-slate-700 rounded-xl px-4 py-3 outline-none"
          >
            <option>All</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredChallenges.map((challenge) => (
            <article
              key={challenge.id}
              className="bg-[#151e30] border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/50 transition-colors"
            >
              <div className="flex justify-between items-center mb-5">
                <span className="text-cyan-400 text-sm">
                  {challenge.category}
                </span>

                <span
                  className={`text-xs px-3 py-1 rounded-full ${
                    challenge.difficulty === "Easy"
                      ? "bg-green-500/10 text-green-400"
                      : challenge.difficulty === "Medium"
                        ? "bg-yellow-500/10 text-yellow-400"
                        : "bg-red-500/10 text-red-400"
                  }`}
                >
                  {challenge.difficulty}
                </span>
              </div>

              <h2 className="font-semibold text-lg mb-3">
                {challenge.title}
              </h2>

              <p className="text-sm text-slate-400 mb-6">
                {challenge.description}
              </p>

              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-400">
                  {challenge.points} points
                </span>

                <Link
                  href={`/problems/${challenge.slug}`}
                  className="text-cyan-400 text-sm hover:text-cyan-300"
                >
                  Solve challenge →
                </Link>
              </div>
            </article>
          ))}
        </div>

        {filteredChallenges.length === 0 && (
          <p className="text-center text-slate-400 py-16">
            No matching challenges found.
          </p>
        )}
      </div>
    </main>
  );
}
