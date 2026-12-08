import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { apply } from "./actions";

export default async function Job({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params; const { error } = await searchParams;
  const { supabase, profile } = await getUser();
  const { data: j } = await supabase.from("jobs").select("*, companies(name, website, city)").eq("id", id).single();
  if (!j) notFound();
  const co: any = j.companies;
  return (
    <div className="two">
      <article className="card">
        <h1>{j.title}</h1>
        <div className="muted">{co?.name} · {j.country}{j.city ? ` - ${j.city}` : ""} · {new Date(j.created_at).toLocaleDateString("ar")}</div>
        <div className="tags">{[j.specialty, j.job_type, j.degree, j.min_experience ? `${j.min_experience}+ سنوات خبرة` : null].filter(Boolean).map(t => <span key={t}>{t}</span>)}</div>
        <div style={{ whiteSpace: "pre-wrap", marginTop: 18, lineHeight: 1.9 }}>{j.description}</div>
      </article>
      <aside className="card">
        <h3>التقديم على الوظيفة</h3>
        {error && <div className="msg err">{error}</div>}
        {!profile ? <p>يجب <Link href="/auth/login">تسجيل الدخول</Link> أو <Link href="/auth/signup">إنشاء حساب</Link> للتقديم.</p>
        : profile.role !== "applicant" ? <p className="muted">التقديم متاح لحسابات المهندسين فقط.</p>
        : !j.is_open ? <p className="muted">هذا الإعلان مغلق.</p>
        : <form action={apply.bind(null, j.id)} className="stack">
            <label>السيرة الذاتية (PDF فقط، حتى 5MB)<input type="file" name="cv" accept="application/pdf,.pdf" required /></label>
            <label>رسالة قصيرة (اختياري)<textarea name="cover_letter" style={{ minHeight: 90 }} /></label>
            <button>إرسال الطلب</button>
          </form>}
      </aside>
    </div>
  );
}
