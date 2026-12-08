"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/constants";

export async function signup(fd: FormData) {
  const supabase = await createClient();
  const role = fd.get("role") === "company" ? "company" : "applicant";
  const { error } = await supabase.auth.signUp({
    email: String(fd.get("email")),
    password: String(fd.get("password")),
    options: {
      emailRedirectTo: `${SITE}/auth/callback`,
      data: { role, full_name: fd.get("full_name"), company_name: fd.get("company_name"), country: fd.get("country"), phone: fd.get("phone") },
    },
  });
  if (error) redirect(`/auth/signup?role=${role}&error=${encodeURIComponent(error.message)}`);
  redirect("/auth/login?msg=" + encodeURIComponent("تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. افتحها لتفعيل حسابك."));
}

export async function login(fd: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
  if (error) redirect("/auth/login?error=" + encodeURIComponent("البريد أو كلمة المرور غير صحيحة، أو الحساب غير مفعّل بعد"));
  redirect("/");
}
