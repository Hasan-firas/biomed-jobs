import { waLink } from "@/lib/util";
import JobTabs from "../JobTabs";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "وظائف من القنوات | وظائف الهندسة الطبية" };


export default async function External({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("external_jobs").select("*").eq("hidden", false).order("posted_at", { ascending: false }).limit(60);
  const term = q?.replace(/[%,()]/g, "").trim();
  if (term) query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);
  const { data: jobs, error } = await query;
  if (error) console.error("external_jobs", error);
  return (
    <>
      <JobTabs on="external" />
      <section className="hero" style={{ paddingBottom: 14 }}>
        <h1>وظائف <span>من القنوات</span></h1>
        <p>أحدث إعلانات الهندسة الطبية المنشورة بقنوات التليگرام والواتساب وغيرها، مجمّعة بمكان واحد. التقديم يكون مباشرة على إيميل أو رقم الشركة.</p>
        <form className="search">
          <input name="q" aria-label="بحث" placeholder="ابحث… مثلاً: بغداد، صيانة، مندوب" defaultValue={q} />
          <button>بحث</button>
        </form>
      </section>
      <div className="grid">
        {jobs?.length ? jobs.map((j: any) => (
          <article key={j.id} className="card">
            <h3 style={{ fontSize: 17, margin: "0 0 4px" }}>{j.title}</h3>
            <div className="muted">{new Date(j.posted_at).toLocaleDateString("ar")} · {j.source_url.startsWith("https://t.me/") ? `قناة @${j.source}` : `منشور من ${j.source}`}</div>
            <details style={{ marginTop: 10 }}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>تفاصيل الإعلان</summary>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.9, marginTop: 8 }}>{j.body}</div>
            </details>
            <div className="contact" style={{ marginTop: 12 }}>
              {j.emails.map((e: string) => <a key={e} href={`mailto:${e}`} dir="ltr">{e}</a>)}
              {j.phones.map((p: string) => <a key={p} href={waLink(p)} target="_blank" rel="noopener noreferrer" dir="ltr">واتساب {p}</a>)}
              {/^https?:\/\//.test(j.source_url) && <a href={j.source_url} target="_blank" rel="noopener noreferrer">المصدر</a>}
            </div>
          </article>
        )) : <div className="card empty">{error && <div className="msg err" style={{ marginBottom: 12 }}>{error.code === "42P01" || /does not exist|schema cache/i.test(error.message) ? "قسم الوظائف من القنوات بعده ما مفعّل (جدول external_jobs غير موجود)." : "تعذّر تحميل الإعلانات حالياً."}</div>}<b>لا توجد إعلانات حالياً</b><span className="muted">{term ? "جرّب كلمة ثانية." : "الإعلانات الجديدة من القنوات تظهر هنا أول بأول."}</span></div>}
      </div>
      <p className="muted" style={{ textAlign: "center", marginTop: 20 }}>هاي الإعلانات منقولة من قنوات عامة، والمنصة مو مسؤولة عن محتواها. تأكد من الشركة قبل ما ترسل بياناتك، ولا تدفع أي مبلغ للتوظيف.</p>
    </>
  );
}
