"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SubmissionReviewActions({
  submissionId,
  onReviewed,
}: {
  submissionId: string;
  onReviewed: () => void;
}) {
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function review(decision: "accepted" | "rejected") {
    setBusy(true);
    setMessage("");

    const supabase = createClient();
    const { error } = await supabase.rpc("review_submission", {
      p_submission_id: submissionId,
      p_decision: decision,
      p_feedback: feedback.trim() || null,
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    onReviewed();
  }

  return (
    <div className="mt-4 border-t border-slate-800 pt-4">
      <label className="mb-2 block text-sm text-slate-300" htmlFor={`feedback-${submissionId}`}>
        Reviewer feedback (optional)
      </label>
      <textarea
        id={`feedback-${submissionId}`}
        value={feedback}
        onChange={(event) => setFeedback(event.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Give the learner useful feedback..."
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
      />
      {message && <p role="alert" className="mt-2 text-sm text-rose-300">{message}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => review("accepted")}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Accept and award points"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => review("rejected")}
          className="rounded-lg border border-rose-500/50 px-4 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
        >
          Reject submission
        </button>
      </div>
    </div>
  );
}
