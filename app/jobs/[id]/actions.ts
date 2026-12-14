"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { esc } from "@/lib/util";

const MAX = 5 * 1024 * 1024;

export async function apply(jobId: number, fd: FormData) {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/auth/login");
  if (profile?.role !== "applicant") redirect(`/jobs/${jobId}?error=` + encodeURIComponent("التقديم متاح لحسابات المهندسين فقط"));
  const back = (e: string) => redirect(`/jobs/${jobId}?error=` + encodeURIComponent(e));

  const file = fd.get("cv") as File | null;
  if (!file || file.size === 0) back("يرجى إرفاق السيرة الذاتية");
  if (file!.size > MAX) back("حجم الملف يجب ألا يتجاوز 5MB");
  const buf = Buffer.from(await file!.arrayBuffer());
  // التحقق من أن الملف PDF حقيقي (وليس فقط الامتداد)
  if (file!.type !== "application/pdf" || buf.subarray(0, 5).toString() !== "%PDF-") back("يُقبل ملف PDF فقط");

  const path = `${user!.id}/${jobId}-${Date.now()}.pdf`;
  const up = await supabase.storage.from("cvs").upload(path, buf, { contentType: "application/pdf" });
  if (up.error) back("فشل رفع الملف، حاول مرة أخرى");

  const { error } = await supabase.from("applications").insert({ job_id: jobId, applicant_id: user!.id, cv_path: path, cover_letter: fd.get("cover_letter") || null });
  if (error) { await supabase.storage.from("cvs").remove([path]); back(error.code === "23505" ? "لقد قدّمت على هذه الوظيفة مسبقاً" : "تعذر إرسال الطلب، حاول مرة أخرى"); }

  // إرسال نسخة للشركة على الإيميل إذا اختارت ذلك
  const { data: job } = await supabase.from("jobs").select("title, companies(contact_email, receive_mode)").eq("id", jobId).single();
  const co: any = job?.companies;
  if (co && co.receive_mode !== "site") {
    const { data: signed } = await supabase.storage.from("cvs").createSignedUrl(path, 60 * 60 * 24 * 7);
    await sendEmail(co.contact_email, `متقدم جديد: ${job!.title}`,
      `<p>تقدّم <b>${esc(profile.full_name)}</b> (${esc(profile.experience_years)} سنوات خبرة، ${esc(profile.degree ?? "-")}) على وظيفة <b>${esc(job!.title)}</b>.</p>
       <p><a href="${esc(signed?.signedUrl)}">تحميل السيرة الذاتية (PDF)</a> — الرابط صالح 7 أيام.</p>`);
  }
  redirect("/me?msg=" + encodeURIComponent("تم إرسال طلبك بنجاح"));
}
