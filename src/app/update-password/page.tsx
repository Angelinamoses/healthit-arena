import { redirect } from "next/navigation";
import UpdatePasswordForm from "@/components/auth/update-password-form";
import { createClient } from "@/lib/supabase/server";

export default async function UpdatePasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?error=recovery_session_missing");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b1120] px-4 py-12">
      <UpdatePasswordForm />
    </main>
  );
}
