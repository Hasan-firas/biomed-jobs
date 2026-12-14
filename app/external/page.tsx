import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "وظائف من القنوات | وظائف الهندسة الطبية" };

const wa = (p: string) => `https://wa.me/964${p.slice(1)}`;

export default async function External({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("external_jobs").select("*").eq("hidden", false).order("posted_at", { ascending: false }).limit(60);
  const term = q?.replace(/[%,()]/g, "").trim();
  if (term) query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);
  const { data: jobs } = await query;
  return (
    <>
      <section className="hero" style={{ paddingBottom: 14 }}>
        <h1>وظائف <span>من القنوات</span></h1>
        <p>أحدث إعلانات الهندسة الطبية المنشورة بقنوات التليگرام، مجمّعة بمكان واحد. التقديم يكون مباشرة على إيميل أو رقم الشركة.</p>
        <form className="search">
          <input name="q" aria-label="بحث" placeholder="ابحث… مثلاً: بغداد، صيانة، مندوب" defaultValue={q} />
          <button>بحث</button>
        </form>
        <div className="tabs" style={{ justifyContent: "center" }}><Link href="/">وظائف المنصة</Link><Link href="/external" className="on">وظائف من القنوات</Link></div>
      </section>
      <div className="grid">
        {jobs?.length ? jobs.map((j: any) => (
          <article key={j.id} className="card">
            <h3 style={{ fontSize: 17, margin: "0 0 4px" }}>{j.title}</h3>
            <div className="muted">{new Date(j.posted_at).toLocaleDateString("ar")} · قناة @{j.source}</div>
            <details style={{ marginTop: 10 }}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>تفاصيل الإعلان</summary>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.9, marginTop: 8 }}>{j.body}</div>
            </details>
            <div className="contact" style={{ marginTop: 12 }}>
              {j.emails.map((e: string) => <a key={e} href={`mailto:${e}`} dir="ltr">{e}</a>)}
              {j.phones.map((p: string) => <a key={p} href={wa(p)} target="_blank" rel="noopener noreferrer" dir="ltr">واتساب {p}</a>)}
              <a href={j.source_url} target="_blank" rel="noopener noreferrer">المصدر</a>
            </div>
          </article>
        )) : <div className="card muted">لا توجد إعلانات حالياً.</div>}
      </div>
      <p className="muted" style={{ textAlign: "center", marginTop: 20 }}>هاي الإعلانات منقولة من قنوات عامة، والمنصة مو مسؤولة عن محتواها. تأكد من الشركة قبل ما ترسل بياناتك، ولا تدفع أي مبلغ للتوظيف.</p>
    </>
  );
}
