"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export async function saveProfile(fd: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/auth/login");
  const f = (k: string) => (fd.get(k) as string) || null;
  await supabase.from("profiles").update({ full_name: f("full_name"), phone: f("phone"), country: f("country"), degree: f("degree"),
    specialty: f("specialty"), sub_specialty: f("sub_specialty"), job_alerts: ["country", "all", "off"].includes(String(fd.get("job_alerts"))) ? String(fd.get("job_alerts")) : "country", experience_years: Number(fd.get("experience_years") || 0) }).eq("id", user.id);
  redirect("/me?msg=" + encodeURIComponent("تم حفظ ملفك"));
}

export async function markRead() {
  const { supabase, user } = await getUser();
  if (user) await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  redirect("/me");
}
