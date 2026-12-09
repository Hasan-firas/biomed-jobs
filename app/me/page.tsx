import Link from "next/link";
import { Fragment } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { COUNTRIES, DEGREES, STATUS } from "@/lib/constants";
import { saveProfile, markRead } from "./actions";
import PushButton from "../push/PushButton";

export default async function Me({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { supabase, user, profile: p } = await getUser();
  if (!user || p?.role !== "applicant") redirect("/auth/login");
  const [{ data: notes }, { data: apps }] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("applications").select("*, jobs(id, title, companies(name, contact_email, phone, website))").eq("applicant_id", user.id).order("created_at", { ascending: false }),
  ]);
  const unread = notes?.some((n: any) => !n.read);
  return (
    <>
      {msg && <div className="msg">{msg}</div>}
      <PushButton />
      <div className="card">
        <div className="row" style={{ alignItems: "center" }}><h2>🔔 الإشعارات</h2>{unread && <form action={markRead} style={{ flex: 0 }}><button className="sec">تعليم كمقروء</button></form>}</div>
        {notes?.length ? notes.map((n: any) => <Link key={n.id} href={n.link ?? "/me"} className={`note ${n.read ? "" : "new"}`} style={{ display: "block", color: "inherit" }}><b>{n.title}</b><div className="muted" style={{ whiteSpace: "pre-wrap" }}>{n.body}</div></Link>)
          : <p className="muted">لا توجد إشعارات.</p>}
      </div>
      <div className="card">
        <h2>طلباتي</h2>
        {apps?.length ? <table><tbody>{apps.map((a: any) => (<Fragment key={a.id}>
          <tr><td><Link href={`/jobs/${a.jobs.id}`}>{a.jobs.title}</Link><div className="muted">{a.jobs.companies?.name}</div></td>
            <td><span className={`badge ${a.status}`}>{STATUS[a.status]}</span></td><td><a href={`/cv/${a.id}`} target="_blank">السيفي</a></td></tr>
          {(a.status === "interview" || a.status === "hired") && <tr><td colSpan={3}><div className="note new">
            {a.interview_details && <><b>📅 تفاصيل المقابلة</b><div style={{ whiteSpace: "pre-wrap", marginBottom: 8 }}>{a.interview_details}</div></>}
            <b>📞 للتواصل مع {a.jobs.companies?.name}</b>
            <div className="contact">
              <Link href={`/chat/${a.id}`} className="btn">💬 محادثة الشركة</Link>
              {a.jobs.companies?.contact_email && <a href={`mailto:${a.jobs.companies.contact_email}`} dir="ltr">✉️ {a.jobs.companies.contact_email}</a>}
              {a.jobs.companies?.phone && <a href={`tel:${a.jobs.companies.phone}`} dir="ltr">📱 {a.jobs.companies.phone}</a>}
              {a.jobs.companies?.phone && <a href={`https://wa.me/${a.jobs.companies.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">💬 واتساب</a>}
            </div>
          </div></td></tr>}</Fragment>))}</tbody></table>
          : <p className="muted">ما قدّمت على أي وظيفة بعد. <Link href="/">تصفّح الوظائف</Link></p>}
      </div>
      <div className="card">
        <h2>ملفي المهني</h2>
        <p className="muted">هذه البيانات تساعد الشركات على فرز المتقدمين.</p>
        <form action={saveProfile} className="stack">
          <div className="row">
            <label>الاسم<input name="full_name" defaultValue={p.full_name ?? ""} required /></label>
            <label>الهاتف<input name="phone" defaultValue={p.phone ?? ""} dir="ltr" /></label>
            <label>الدولة<select name="country" defaultValue={p.country ?? ""}>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></label>
          </div>
          <div className="row">
            <label>الشهادة<select name="degree" defaultValue={p.degree ?? ""}><option value="">—</option>{DEGREES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>التخصص<input name="specialty" defaultValue={p.specialty ?? ""} maxLength={100} placeholder="مثلاً: هندسة طبية، هندسة الأجهزة الطبية" /></label>
            <label>سنوات الخبرة<input name="experience_years" type="number" min={0} defaultValue={p.experience_years} /></label>
          </div>
          <label>التخصص الدقيق في المجال (اختياري، في حال عملت سابقاً)<input name="sub_specialty" defaultValue={p.sub_specialty ?? ""} maxLength={150} placeholder="مثلاً: صيانة أجهزة الرنين المغناطيسي، معايرة أجهزة المختبر" /></label>
          <label>🔔 تنبيهات الوظائف الجديدة
            <select name="job_alerts" defaultValue={p.job_alerts ?? "country"}>
              <option value="country">وظائف دولتي فقط</option>
              <option value="all">كل الدول العربية</option>
              <option value="off">إيقاف التنبيهات</option>
            </select>
          </label>
          <button className="sec">حفظ</button>
        </form>
      </div>
    </>
  );
}
