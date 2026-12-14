import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { COUNTRIES } from "@/lib/constants";

type SP = Promise<{ q?: string; country?: string; msg?: string }>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  const { q, country, msg } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("jobs").select("*, companies(name)").eq("is_open", true).order("created_at", { ascending: false }).limit(50);
  const term = q?.replace(/[%,()]/g, "").trim();
  // البحث بالمسمى أو التخصص أو الوصف
  if (term) query = query.or(`title.ilike.%${term}%,specialty.ilike.%${term}%,description.ilike.%${term}%`);
  if (country) query = query.eq("country", country);
  const { data: jobs } = await query;

  return (
    <>
      {msg && <div className="msg">{msg}</div>}
      <section className="hero hero-split" data-enter>
        <div className="hero-copy">
          <h1>وظائف <span>الهندسة الطبية</span> في الوطن العربي</h1>
          <p>منصة متخصصة تجمع المهندسين الطبيين بالمستشفيات والشركات. النشر مجاني للشركات.</p>
          <form className="search">
            <input name="q" aria-label="بحث" placeholder="ابحث بالمسمى أو التخصص… مثلاً: صيانة أشعة" defaultValue={q} />
            <select name="country" aria-label="الدولة" defaultValue={country ?? ""}><option value="">كل الدول</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
            <button>ابحث عن وظيفة</button>
          </form>
        </div>
        <figure className="hero-photo">
          {/* صورة مؤقتة (ويكيميديا: GeorgeWilliams21، CC BY-SA 4.0) — استبدلها بصورة خاصة بالمنصة */}
          <img src="/assets/img/mri-1280.jpg" srcSet="/assets/img/mri-640.jpg 640w, /assets/img/mri-1280.jpg 1280w" sizes="(max-width: 860px) 100vw, 48vw" width={1280} height={854} alt="مهندس طبي بجانب جهاز رنين مغناطيسي" fetchPriority="high" />
        </figure>
      </section>
      <nav className="tabs" aria-label="نوع الوظائف"><Link href="/" className="on">وظائف المنصة</Link><Link href="/external">وظائف من القنوات</Link></nav>
      <div className="results">
        <h2>{term || country ? "نتائج البحث" : "أحدث الوظائف"}</h2>
        <span className="muted">{jobs?.length ?? 0} وظيفة</span>
      </div>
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
        )) : <div className="card empty">{term || country ? <><b>لا توجد وظائف مطابقة حالياً</b><span className="muted">جرّب كلمة أخرى أو اختر «كل الدول».</span></> : <><b>لا توجد وظائف منشورة بعد</b><span className="muted">تابعنا، الوظائف الجديدة تظهر هنا فور نشرها.</span></>}{(term || country) && <p><Link href="/" className="btn sec">عرض كل الوظائف</Link></p>}</div>}
      </div>
    </>
  );
}
