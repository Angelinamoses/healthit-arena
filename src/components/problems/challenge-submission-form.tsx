"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type SubmissionType = "text" | "code" | "json";

export default function ChallengeSubmissionForm({
  challengeId,
  challengeSlug,
}: {
  challengeId: number;
  challengeSlug: string;
}) {
  const [submissionType, setSubmissionType] = useState<SubmissionType>("code");
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const trimmedAnswer = answer.trim();
    if (!trimmedAnswer) {
      setStatus("error");
      setMessage("Add your answer before submitting.");
      return;
    }

    if (submissionType === "json") {
      try {
        JSON.parse(trimmedAnswer);
      } catch {
        setStatus("error");
        setMessage("Your structured answer must be valid JSON.");
        return;
      }
    }

    setStatus("submitting");

    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        window.location.assign(`/login?next=${encodeURIComponent(`/problems/${challengeSlug}`)}`);
        return;
      }

      const { error } = await supabase.from("submissions").insert({
        user_id: user.id,
        challenge_id: challengeId,
        submission_type: submissionType,
        answer: trimmedAnswer,
        status: "pending",
      });

      if (error) throw error;

      setStatus("success");
      setAnswer("");
      setMessage("Your submission has been received and is awaiting review. Points are awarded after validation.");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn't save your submission. Please try again."
      );
    }
  }

  return (
    <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">Your submission</p>
        <h2 className="mt-2 text-2xl font-bold">Submit your solution</h2>
        <p className="mt-2 text-sm text-slate-400">
          Choose the answer format that fits the task. Submissions are stored for review; points are not awarded automatically yet.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="submission-type" className="mb-2 block text-sm font-medium text-slate-300">
            Answer format
          </label>
          <select
            id="submission-type"
            value={submissionType}
            onChange={(event) => setSubmissionType(event.target.value as SubmissionType)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
          >
            <option value="code">Code / SQL</option>
            <option value="text">Written explanation</option>
            <option value="json">Structured JSON / FHIR resource</option>
          </select>
        </div>

        <div>
          <label htmlFor="submission-answer" className="mb-2 block text-sm font-medium text-slate-300">
            Your answer
          </label>
          <textarea
            id="submission-answer"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            rows={10}
            maxLength={20000}
            required
            placeholder={
              submissionType === "code"
                ? "Write your SQL or Python solution here..."
                : submissionType === "json"
                  ? 'Paste a valid JSON object, for example: { "resourceType": "Patient" }'
                  : "Explain your approach and reasoning..."
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400"
          />
          <p className="mt-2 text-right text-xs text-slate-500">{answer.length}/20000</p>
        </div>

        {message && (
          <p
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm ${
              status === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300"
            }`}
          >
            {message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={status === "submitting"}
            className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "submitting" ? "Submitting..." : "Submit for review"}
          </button>
          <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white">
            View dashboard
          </Link>
        </div>
      </form>
    </section>
  );
}
