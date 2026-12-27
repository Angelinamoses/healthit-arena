"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ProfileEditorProps = {
  userId: string;
  initialFullName: string;
  initialUsername: string;
  initialAvatarUrl: string | null;
};

export default function ProfileEditor({
  userId,
  initialFullName,
  initialUsername,
  initialAvatarUrl,
}: ProfileEditorProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [username, setUsername] = useState(initialUsername);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError("Username must be 3–20 characters and contain only letters, numbers, or underscores.");
      setSaving(false);
      return;
    }

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        username: cleanUsername,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    setSaving(false);

    if (updateError) {
      setError(
        updateError.code === "23505"
          ? "That username is already taken. Try another one."
          : updateError.message
      );
      return;
    }

    setMessage("Your profile has been saved.");
  }

  async function uploadAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Your image must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${userId}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("profile-avatars")
      .upload(filePath, file, { contentType: file.type });

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage
      .from("profile-avatars")
      .getPublicUrl(filePath);

    const newAvatarUrl = data.publicUrl;
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: newAvatarUrl, updated_at: new Date().toISOString() })
      .eq("id", userId);

    setUploading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setAvatarUrl(newAvatarUrl);
    setMessage("Profile picture updated.");
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h2 className="text-xl font-semibold">Edit your profile</h2>
      <p className="mt-1 text-sm text-slate-400">
        Update the details other learners see.
      </p>

      <div className="mt-6 flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt="Your profile"
            className="h-16 w-16 rounded-full border border-slate-700 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800 text-2xl font-semibold text-cyan-400">
            {fullName.trim().charAt(0).toUpperCase() || "?"}
          </div>
        )}
        <label className="cursor-pointer rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:border-cyan-400">
          {uploading ? "Uploading..." : "Upload picture"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={uploading}
            onChange={uploadAvatar}
          />
        </label>
      </div>

      <form onSubmit={saveProfile} className="mt-6 space-y-4">
        <div>
          <label htmlFor="profile-name" className="mb-2 block text-sm text-slate-300">
            Display name
          </label>
          <input
            id="profile-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={80}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
          />
        </div>

        <div>
          <label htmlFor="profile-username" className="mb-2 block text-sm text-slate-300">
            Username
          </label>
          <input
            id="profile-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={20}
            required
            placeholder="your_username"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
          />
          <p className="mt-1 text-xs text-slate-500">
            3–20 letters, numbers, or underscores.
          </p>
        </div>

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        {message && <p role="status" className="text-sm text-emerald-400">{message}</p>}

        <button
          type="submit"
          disabled={saving || uploading}
          className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </section>
  );
}
