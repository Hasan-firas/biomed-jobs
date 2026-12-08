import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { COUNTRIES, DEGREES, SPECIALTIES, STATUS } from "@/lib/constants";
import { saveProfile, markRead } from "./actions";
import PushButton from "../push/PushButton";

export default async function Me({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { supabase, user, profile: p } = await getUser();
  if (!user || p?.role !== "applicant") redirect("/auth/login");
  const [{ data: notes }, { data: apps }] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("applications").select("*, jobs(id, title, companies(name))").eq("applicant_id", user.id).order("created_at", { ascending: false }),
  ]);
  const unread = notes?.some((n: any) => !n.read);
  return (
    <>
      {msg && <div className="msg">{msg}</div>}
      <PushButton />
      <div className="card">
        <div className="row" style={{ alignItems: "center" }}><h2>🔔 الإشعارات</h2>{unread && <form action={markRead} style={{ flex: 0 }}><button className="sec">تعليم كمقروء</button></form>}</div>
        {notes?.length ? notes.map((n: any) => <div key={n.id} className={`note ${n.read ? "" : "new"}`}><b>{n.title}</b><div className="muted">{n.body}</div></div>)
          : <p className="muted">لا توجد إشعارات.</p>}
      </div>
      <div className="card">
        <h2>طلباتي</h2>
        {apps?.length ? <table><tbody>{apps.map((a: any) => (
          <tr key={a.id}><td><Link href={`/jobs/${a.jobs.id}`}>{a.jobs.title}</Link><div className="muted">{a.jobs.companies?.name}</div></td>
            <td><span className={`badge ${a.status}`}>{STATUS[a.status]}</span></td><td><a href={`/cv/${a.id}`} target="_blank">السيفي</a></td></tr>))}</tbody></table>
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
            <label>الاختصاص<select name="specialty" defaultValue={p.specialty ?? ""}><option value="">—</option>{SPECIALTIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>سنوات الخبرة<input name="experience_years" type="number" min={0} defaultValue={p.experience_years} /></label>
          </div>
          <button className="sec">حفظ</button>
        </form>
      </div>
    </>
  );
}
