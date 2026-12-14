import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import ConfirmButton from "./ConfirmButton";
import { sendEmail } from "@/lib/email";
import { pushToCompany } from "@/lib/push";
import { esc } from "@/lib/util";
import { SITE } from "@/lib/constants";
import { CHANNELS, fetchChannel, titleOf, emailsOf, phonesOf } from "@/lib/telegram";

async function importExternal() {
  "use server";
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") return;
  let added = 0, msg = "";
  try {
    for (const ch of CHANNELS) {
      const rows = await fetchChannel(ch, 3);
      const { data, error } = await supabase.from("external_jobs").upsert(rows, { onConflict: "source_url", ignoreDuplicates: true }).select("id");
      if (error) throw error;
      added += data?.length ?? 0;
    }
    msg = `انضافت ${added} وظيفة جديدة من القنوات`;
  } catch (e: any) { msg = `صار خطأ بالسحب: ${e.message ?? e}`; }
  revalidatePath("/external");
  redirect(`/admin?msg=${encodeURIComponent(msg)}`);
}
const SOURCES = ["واتساب", "فيسبوك", "لينكدإن", "إنستغرام", "تليگرام", "موقع توظيف", "أخرى"];

async function addManual(fd: FormData) {
  "use server";
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") return;
  const body = String(fd.get("body") || "").trim().slice(0, 8000);
  const source = SOURCES.includes(String(fd.get("source"))) ? String(fd.get("source")) : "أخرى";
  const link = String(fd.get("link") || "").trim();
  const title = String(fd.get("title") || "").trim().slice(0, 200) || titleOf(body);
  const emails = emailsOf(body), phones = phonesOf(body);
  let msg: string;
  if (body.length < 20) msg = "الصق نص الإعلان كامل";
  else if (!emails.length && !phones.length && !/^https?:\/\//.test(link)) msg = "الإعلان ما بي إيميل ولا رقم ولا رابط للتقديم — ضيف وحدة منهن";
  else {
    const { error } = await supabase.from("external_jobs").insert({
      source, title, body, emails, phones, posted_at: new Date().toISOString(),
      source_url: /^https?:\/\//.test(link) ? link : `manual:${crypto.randomUUID()}`,
    });
    msg = error ? (error.code === "23505" ? "هذا الإعلان مضاف من قبل" : `تعذّرت الإضافة: ${error.message}`) : "تمت إضافة الإعلان ✓";
  }
  revalidatePath("/external");
  redirect(`/admin?msg=${encodeURIComponent(msg)}#manual`);
}

async function hideExternal(id: number, v: boolean) {
  "use server";
  const { supabase } = await getUser();
  await supabase.from("external_jobs").update({ hidden: v }).eq("id", id);
  revalidatePath("/admin"); revalidatePath("/external");
}

async function verify(id: string, v: boolean) {
  "use server";
  const { supabase } = await getUser();
  const { error } = await supabase.rpc("admin_set_verified", { cid: id, v });
  if (!error && v) {
    // تبليغ الشركة: إيميل + إشعار هاتف (الإشعار داخل الموقع يسويه الـtrigger)
    const { data: c } = await supabase.from("companies").select("name, contact_email, profiles(email)").eq("id", id).single();
    const co: any = c;
    const to = co?.contact_email || co?.profiles?.email;
    if (to) await sendEmail(to, "🎉 مبروك! تم توثيق حسابكم في منصة وظائف الهندسة الطبية",
      `<p>هلا بيكم فريق <b>${esc(co.name)}</b> 👋</p>
       <p>يسعدنا نبلّغكم إنه <b>تم توثيق حسابكم</b> في منصة وظائف الهندسة الطبية.</p>
       <p>هسه تگدرون تنشرون وظايفكم ببلاش وبدون حدود، وتوصلكم السيڤيات مرتبة، والمهندسين يوصلهم إشعار أول ما تنزل وظيفتكم.</p>
       <p><a href="${SITE}/company" style="display:inline-block;background:#f97316;color:#fff;padding:10px 22px;border-radius:10px;text-decoration:none;font-weight:bold">انشروا أول وظيفة</a></p>
       <p>إذا تحتاجون أي مساعدة، ردّوا على هذا الإيميل.<br>م. حسن فراس — منصة وظائف الهندسة الطبية</p>`);
    await pushToCompany(supabase, id, { title: "🎉 مبروك! تم توثيق حسابكم", body: "تگدرون هسه تنشرون وظايفكم ببلاش على المنصة", url: "/company" });
  }
  revalidatePath("/admin");
}
async function delUser(id: string) {
  "use server";
  const { supabase } = await getUser();
  await supabase.rpc("admin_delete_user", { uid: id });
  revalidatePath("/admin");
}
async function delJob(id: number) {
  "use server";
  const { supabase } = await getUser();
  await supabase.from("jobs").delete().eq("id", id);
  revalidatePath("/admin");
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") redirect("/");
  const [{ data: cos }, { data: jobs }, { data: ext }] = await Promise.all([
    supabase.from("companies").select("*").order("verified").order("created_at", { ascending: false }),
    supabase.from("jobs").select("id, title, country, companies(name)").order("created_at", { ascending: false }).limit(50),
    supabase.from("external_jobs").select("id, title, source, source_url, posted_at, hidden").order("posted_at", { ascending: false }).limit(40),
  ]);
  return (
    <>
      <h1>الإدارة</h1>
      {msg && <div className="msg">{msg}</div>}
      <div className="card"><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div><h2 style={{ margin: 0 }}>وظائف من القنوات</h2><div className="muted">يسحب أحدث الإعلانات من {CHANNELS.map(c => "@" + c).join("، ")} ويضيف الجديد بس.</div></div>
        <form action={importExternal}><button>سحب أحدث الوظائف</button></form></div>
        <p className="muted" style={{ marginTop: 8 }}>السحب يصير تلقائياً كل يوم، والزر للسحب الفوري.</p>
        <details id="manual" style={{ margin: "14px 0" }}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>+ إضافة إعلان يدوي (من واتساب، فيسبوك، …)</summary>
          <form action={addManual} className="stack" style={{ marginTop: 12 }}>
            <label>نص الإعلان (الصقه كامل)<textarea name="body" required placeholder="الصق الإعلان هنا… الإيميل والرقم ينسحبون تلقائياً" /></label>
            <div className="row">
              <label>المصدر<select name="source">{SOURCES.map(s => <option key={s}>{s}</option>)}</select></label>
              <label>العنوان (اختياري)<input name="title" placeholder="يطلع تلقائياً من النص" /></label>
              <label>رابط المنشور (اختياري)<input name="link" dir="ltr" placeholder="https://…" /></label>
            </div>
            <button>إضافة الإعلان</button>
          </form>
        </details>
        <table><tbody>{ext?.map((j: any) => (
          <tr key={j.id}><td>{j.title}<div className="muted">{new Date(j.posted_at).toLocaleDateString("ar")} · {j.source_url.startsWith("https://t.me/") ? "@" + j.source : j.source}{j.hidden ? " · مخفية" : ""}</div></td>
            <td><form action={hideExternal.bind(null, j.id, !j.hidden)}><button className="sec">{j.hidden ? "إظهار" : "إخفاء"}</button></form></td></tr>))}</tbody></table></div>
      <div className="card"><h2>الشركات</h2><table><tbody>{cos?.map((c: any) => (
        <tr key={c.id}><td><b>{c.name}</b><div className="muted" dir="ltr" style={{ textAlign: "right" }}>{c.contact_email} {c.website}</div><div className="muted">{c.country}</div></td>
          <td>{c.verified ? <span className="badge hired">موثّقة</span> : <span className="badge">بانتظار المراجعة</span>}</td>
          <td><div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><form action={verify.bind(null, c.id, !c.verified)}><button className={c.verified ? "sec" : ""}>{c.verified ? "إلغاء التوثيق" : "توثيق"}</button></form>
            <form action={delUser.bind(null, c.id)}><ConfirmButton msg={`متأكد تريد تحذف حساب ${c.name}؟ راح تنحذف كل إعلاناته وبياناته نهائياً.`}>حذف الحساب</ConfirmButton></form></div></td></tr>))}</tbody></table></div>
      <div className="card"><h2>آخر الإعلانات</h2><table><tbody>{jobs?.map((j: any) => (
        <tr key={j.id}><td>{j.title}<div className="muted">{j.companies?.name} · {j.country}</div></td>
          <td><form action={delJob.bind(null, j.id)}><button className="sec">حذف</button></form></td></tr>))}</tbody></table></div>
    </>
  );
}
