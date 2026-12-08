import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { COUNTRIES, SPECIALTIES } from "@/lib/constants";

type SP = Promise<{ q?: string; country?: string; specialty?: string; msg?: string }>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  const { q, country, specialty, msg } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("jobs").select("*, companies(name)").eq("is_open", true).order("created_at", { ascending: false }).limit(50);
  if (q) query = query.or(`title.ilike.%${q.replace(/[%,()]/g, "")}%,description.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (country) query = query.eq("country", country);
  if (specialty) query = query.eq("specialty", specialty);
  const { data: jobs } = await query;

  return (
    <>
      {msg && <div className="msg">{msg}</div>}
      <section className="hero">
        <h1>وظائف <span>الهندسة الطبية</span> في الوطن العربي</h1>
        <p>منصة متخصصة تجمع المهندسين الطبيين بالمستشفيات والشركات. النشر مجاني للشركات.</p>
        <form className="search">
          <input name="q" placeholder="ابحث عن وظيفة… مثلاً: مهندس صيانة أشعة" defaultValue={q} />
          <select name="country" defaultValue={country ?? ""}><option value="">كل الدول</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
          <select name="specialty" defaultValue={specialty ?? ""}><option value="">كل الاختصاصات</option>{SPECIALTIES.map(c => <option key={c}>{c}</option>)}</select>
          <button>بحث</button>
        </form>
      </section>
      <div className="grid">
        {jobs?.length ? jobs.map((j: any) => (
          <Link key={j.id} href={`/jobs/${j.id}`} className="card job">
            <div className="co">{j.companies?.name?.[0] ?? "؟"}</div>
            <div>
              <h3>{j.title}</h3>
              <div className="muted">{j.companies?.name} · {j.country}{j.city ? ` - ${j.city}` : ""}</div>
              <div className="tags">{j.specialty && <span>{j.specialty}</span>}{j.job_type && <span>{j.job_type}</span>}{j.min_experience > 0 && <span>{j.min_experience}+ سنوات</span>}</div>
            </div>
          </Link>
        )) : <div className="card muted">لا توجد وظائف مطابقة حالياً.</div>}
      </div>
    </>
  );
}
