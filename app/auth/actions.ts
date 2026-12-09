"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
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
  if (error) {
    const m = error.message.toLowerCase();
    const msg = m.includes("rate limit") ? "تم تجاوز عدد رسائل التأكيد المسموح حالياً. حاول بعد ساعة."
      : m.includes("already registered") ? "هذا البريد مسجّل مسبقاً. سجّل دخول بدلاً من ذلك."
      : m.includes("password") ? "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل."
      : "تعذّر إنشاء الحساب. تأكد من البيانات وحاول مرة أخرى.";
    redirect(`/auth/signup?role=${role}&error=${encodeURIComponent(msg)}`);
  }
  redirect("/auth/login?msg=" + encodeURIComponent("تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. افتحها لتفعيل حسابك."));
}

export async function login(fd: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
  if (error) redirect("/auth/login?error=" + encodeURIComponent(error.message.includes("confirm") ? "الحساب غير مفعّل بعد — افتح رابط التأكيد في بريدك" : "البريد أو كلمة المرور غير صحيحة"));
  const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  // تحديث الهيدر وإرسال كل مستخدم للوحته
  revalidatePath("/", "layout");
  redirect(p?.role === "company" ? "/company" : p?.role === "admin" ? "/admin" : "/me");
}
