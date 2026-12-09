import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { DEGREES, COUNTRIES, STATUS } from "@/lib/constants";
import { setStatus, approveInterview } from "../../actions";

type SP = Promise<{ status?: string; degree?: string; country?: string; minexp?: string }>;

export default async function Applicants({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params; const sp = await searchParams;
  const { supabase, user, profile } = await getUser();
  if (profile?.role !== "company") redirect("/auth/login");
  const { data: job } = await supabase.from("jobs").select("title").eq("id", id).eq("company_id", user!.id).single();
  if (!job) notFound();

  let q = supabase.from("applications").select("*, profiles!inner(full_name, email, phone, country, degree, experience_years, specialty, sub_specialty)")
    .eq("job_id", id).order("created_at", { ascending: false });
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.degree) q = q.eq("profiles.degree", sp.degree);
  if (sp.country) q = q.eq("profiles.country", sp.country);
  if (sp.minexp) q = q.gte("profiles.experience_years", Number(sp.minexp));
  const { data: apps } = await q;

  return (
    <>
      <h1>المتقدمين: {job.title}</h1>
      <form className="card row">
        <label>الحالة<select name="status" defaultValue={sp.status ?? ""}><option value="">الكل</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>الشهادة<select name="degree" defaultValue={sp.degree ?? ""}><option value="">الكل</option>{DEGREES.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>الدولة<select name="country" defaultValue={sp.country ?? ""}><option value="">الكل</option>{COUNTRIES.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>خبرة على الأقل<input name="minexp" type="number" min={0} defaultValue={sp.minexp} /></label>
        <button>فرز</button>
      </form>
      {apps?.length ? apps.map((a: any) => (
        <div key={a.id} className="card">
          <div className="row" style={{ alignItems: "center" }}>
            <div>
              <h3 style={{ margin: 0 }}>{a.profiles.full_name} <span className={`badge ${a.status}`}>{STATUS[a.status]}</span></h3>
              <div className="muted">{a.profiles.country} · {a.profiles.degree ?? "—"} · {a.profiles.experience_years} سنوات · {a.profiles.specialty ?? ""}</div>
              {a.profiles.sub_specialty && <div className="muted">🎯 التخصص الدقيق: {a.profiles.sub_specialty}</div>}
              <div className="muted" dir="ltr" style={{ textAlign: "right" }}>{a.profiles.email} {a.profiles.phone}</div>
            </div>
            <a className="btn" href={`/cv/${a.id}`} target="_blank">📄 فتح السيفي</a>
          </div>
          {a.cover_letter && <p style={{ whiteSpace: "pre-wrap" }}>{a.cover_letter}</p>}
          {(a.status === "interview" || a.status === "hired") && <p><a className="btn" href={`/chat/${a.id}`}>💬 محادثة المتقدم</a></p>}
          {a.interview_details && <div className="note new"><b>تفاصيل المقابلة المرسلة:</b><div style={{ whiteSpace: "pre-wrap" }}>{a.interview_details}</div></div>}
          {a.status !== "interview" && a.status !== "hired" && (
            <details className="interview">
              <summary className="btn">✅ موافقة على مقابلة</summary>
              <form action={approveInterview.bind(null, a.id, Number(id))} className="stack" style={{ marginTop: 10 }}>
                <label>تفاصيل المقابلة (تصل للمتقدم بالإشعار)
                  <textarea name="details" style={{ minHeight: 90 }} placeholder={"الموعد: الأحد 14/12 الساعة 10 صباحاً\nالمكان: بغداد – الكرادة، مقر الشركة (أو رابط Zoom)\nملاحظات: إحضار الشهادة الأصلية"} />
                </label>
                <button>إرسال الموافقة</button>
              </form>
            </details>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            {(["shortlisted", "hired", "rejected"] as const).map(s => (
              <form key={s} action={setStatus.bind(null, a.id, Number(id), s)}><button className="sec" disabled={a.status === s} style={{ width: "100%" }}>{STATUS[s]}</button></form>
            ))}
          </div>
        </div>
      )) : <div className="card muted">لا يوجد متقدمون مطابقون.</div>}
    </>
  );
}
