"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { SITE } from "@/lib/constants";
import { esc } from "@/lib/util";
import { pushToApplicant, pushNewJob } from "@/lib/push";

async function company() {
  const ctx = await getUser();
  if (ctx.profile?.role !== "company") redirect("/auth/login");
  return ctx;
}

export async function createJob(fd: FormData) {
  const { supabase, user } = await company();
  const f = (k: string) => (fd.get(k) as string) || null;
  const { data: job, error } = await supabase.from("jobs").insert({
    company_id: user!.id, title: f("title"), country: f("country"), city: f("city"), specialty: f("specialty"),
    degree: f("degree"), job_type: f("job_type"), min_experience: Number(fd.get("min_experience") || 0), description: f("description"),
  }).select("id, title, country, city").single();
  // إشعار هاتف للمتقدمين المشتركين بالتنبيهات
  if (job) await pushNewJob(supabase, job.id, { title: `🆕 وظيفة جديدة: ${job.title}`, body: `${job.country}${job.city ? " - " + job.city : ""}`, url: `/jobs/${job.id}` });
  redirect("/company?" + (error ? "error=" + encodeURIComponent("تعذر النشر — تأكد أن حساب الشركة موثّق") : "msg=" + encodeURIComponent("تم نشر الإعلان")));
}

export async function toggleJob(id: number, open: boolean) {
  const { supabase } = await company();
  await supabase.from("jobs").update({ is_open: open }).eq("id", id);
  revalidatePath("/company");
}

export async function saveSettings(fd: FormData) {
  const { supabase, user } = await company();
  const f = (k: string) => (fd.get(k) as string) || null;
  await supabase.from("companies").update({ name: f("name"), city: f("city"), website: f("website"), contact_email: f("contact_email"), receive_mode: f("receive_mode") ?? "site", phone: f("phone") }).eq("id", user!.id);
  redirect("/company?msg=" + encodeURIComponent("تم حفظ الإعدادات"));
}

export async function setStatus(appId: number, jobId: number, status: string) {
  const { supabase } = await company();
  if (!["new", "shortlisted", "interview", "rejected", "hired"].includes(status)) return;
  const { data: a } = await supabase.from("applications").update({ status }).eq("id", appId)
    .select("profiles(email, full_name), jobs(title, companies(name))").single();
  // إشعار إيميل (يصل للهاتف) بالإضافة للإشعار داخل الموقع الذي ينشئه الـtrigger
  const p: any = a?.profiles, j: any = a?.jobs;
  if (status === "interview" && p?.email)
    await sendEmail(p.email, "🎉 تمت الموافقة على مقابلتك",
      `<p>مرحباً ${esc(p.full_name)}،</p><p>وافقت <b>${esc(j.companies.name)}</b> على إجراء مقابلة معك لوظيفة <b>${esc(j.title)}</b>. ستتواصل معك الشركة قريباً.</p><p><a href="${SITE}/me">عرض طلباتي</a></p>`);
  const titles: Record<string, string> = { interview: "🎉 تمت الموافقة على مقابلتك", shortlisted: "تم ترشيحك مبدئياً", hired: "🎉 تم قبولك في الوظيفة", rejected: "تحديث على طلبك" };
  if (a && titles[status]) await pushToApplicant(supabase, appId, { title: titles[status], body: `${j.companies.name} — ${j.title}`, url: "/me" });
  revalidatePath(`/company/jobs/${jobId}`);
}

export async function approveInterview(appId: number, jobId: number, fd: FormData) {
  const { supabase } = await company();
  const details = String(fd.get("details") || "").trim().slice(0, 1000) || null;
  const { data: a } = await supabase.from("applications").update({ status: "interview", interview_details: details }).eq("id", appId)
    .select("profiles(email, full_name), jobs(title, companies(name, contact_email, phone))").single();
  const p: any = a?.profiles, j: any = a?.jobs;
  if (p?.email) {
    await sendEmail(p.email, "🎉 تمت الموافقة على مقابلتك",
      `<p>مرحباً ${esc(p.full_name ?? "")}،</p><p>وافقت <b>${esc(j.companies.name)}</b> على مقابلتك لوظيفة <b>${esc(j.title)}</b>.</p>` +
      (details ? `<p><b>تفاصيل المقابلة:</b><br>${esc(details).replace(/\n/g, "<br>")}</p>` : "") +
      `<p>للتواصل: ${esc(j.companies.contact_email ?? "")} ${esc(j.companies.phone ?? "")}</p><p><a href="${SITE}/me">عرض طلباتي</a></p>`);
  }
  if (a) await pushToApplicant(supabase, appId, { title: "🎉 تمت الموافقة على مقابلتك", body: `${j.companies.name} — ${j.title}${details ? "\n" + details : ""}`, url: "/me" });
  revalidatePath(`/company/jobs/${jobId}`);
}
