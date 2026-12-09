import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { COUNTRIES, DEGREES, SPECIALTIES, JOB_TYPES } from "@/lib/constants";
import { createJob, toggleJob, saveSettings } from "./actions";

export default async function Company({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { msg, error } = await searchParams;
  const { supabase, user, profile } = await getUser();
  if (profile?.role !== "company") redirect("/auth/login");
  const { data: co } = await supabase.from("companies").select("*").eq("id", user!.id).single();
  const { data: notes } = await supabase.from("notifications").select("*").eq("read", false).order("created_at", { ascending: false }).limit(10);
  const { data: jobs } = await supabase.from("jobs").select("*, applications(count)").eq("company_id", user!.id).order("created_at", { ascending: false });

  return (
    <>
      <h1>لوحة {co?.name}</h1>
      {msg && <div className="msg">{msg}</div>}{error && <div className="msg err">{error}</div>}
      {notes?.length ? <div className="card"><h2>🔔 رسائل جديدة</h2>{notes.map((n: any) => (
        <Link key={n.id} href={n.link ?? "#"} className="note new" style={{ display: "block", color: "inherit" }}><b>{n.title}</b><div className="muted" style={{ whiteSpace: "pre-wrap" }}>{n.body}</div></Link>))}</div> : null}
      {!co?.verified && <div className="msg err">⏳ حسابك قيد المراجعة. تقدر تنشر الإعلانات بعد ما توثّقه الإدارة.</div>}

      <div className="card">
        <h2>إعلاناتي</h2>
        {jobs?.length ? <table><tbody>{jobs.map((j: any) => (
          <tr key={j.id}>
            <td><b>{j.title}</b><div className="muted">{j.country} · {j.is_open ? "مفتوح" : "مغلق"}</div></td>
            <td><Link className="btn" href={`/company/jobs/${j.id}`}>المتقدمين ({j.applications?.[0]?.count ?? 0})</Link></td>
            <td><form action={toggleJob.bind(null, j.id, !j.is_open)}><button className="sec">{j.is_open ? "إغلاق" : "إعادة فتح"}</button></form></td>
          </tr>))}</tbody></table> : <p className="muted">لا توجد إعلانات بعد.</p>}
      </div>

      {co?.verified && <div className="card">
        <h2>نشر إعلان جديد (مجاناً)</h2>
        <form action={createJob} className="stack">
          <label>المسمى الوظيفي<input name="title" required placeholder="مثلاً: مهندس صيانة أجهزة أشعة" /></label>
          <div className="row">
            <label>الدولة<select name="country" defaultValue={co.country}>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>المدينة<input name="city" /></label>
            <label>نوع الدوام<select name="job_type">{JOB_TYPES.map(c => <option key={c}>{c}</option>)}</select></label>
          </div>
          <div className="row">
            <label>الاختصاص<select name="specialty">{SPECIALTIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>الشهادة المطلوبة<select name="degree">{DEGREES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>أقل خبرة (سنوات)<input name="min_experience" type="number" min={0} defaultValue={0} /></label>
          </div>
          <label>الوصف والمتطلبات<textarea name="description" required /></label>
          <button>نشر الإعلان</button>
        </form>
      </div>}

      <div className="card">
        <h2>إعدادات الشركة واستلام السيفيات</h2>
        <form action={saveSettings} className="stack">
          <div className="row">
            <label>اسم الشركة<input name="name" defaultValue={co?.name} required /></label>
            <label>المدينة<input name="city" defaultValue={co?.city ?? ""} /></label>
            <label>الموقع الإلكتروني<input name="website" defaultValue={co?.website ?? ""} dir="ltr" /></label>
          </div>
          <label>طريقة استلام السيفيات
            <select name="receive_mode" defaultValue={co?.receive_mode}>
              <option value="site">داخل الموقع فقط (صفحة المتقدمين)</option>
              <option value="email">على الإيميل</option>
              <option value="both">الاثنين معاً</option>
            </select>
          </label>
          <div className="row">
            <label>إيميل الاستلام والتواصل<input name="contact_email" type="email" defaultValue={co?.contact_email ?? ""} dir="ltr" /></label>
            <label>هاتف التواصل<input name="phone" type="tel" defaultValue={co?.phone ?? ""} dir="ltr" /></label>
          </div>
          <p className="muted">يظهر إيميل وهاتف التواصل للمتقدم فقط بعد الموافقة على مقابلته.</p>
          <button className="sec">حفظ</button>
        </form>
      </div>
    </>
  );
}
