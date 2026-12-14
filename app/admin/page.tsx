import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import ConfirmButton from "./ConfirmButton";
import { CHANNELS, fetchChannel } from "@/lib/telegram";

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
async function hideExternal(id: number, v: boolean) {
  "use server";
  const { supabase } = await getUser();
  await supabase.from("external_jobs").update({ hidden: v }).eq("id", id);
  revalidatePath("/admin"); revalidatePath("/external");
}

async function verify(id: string, v: boolean) {
  "use server";
  const { supabase } = await getUser();
  await supabase.rpc("admin_set_verified", { cid: id, v });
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
    supabase.from("external_jobs").select("id, title, source, posted_at, hidden").order("posted_at", { ascending: false }).limit(40),
  ]);
  return (
    <>
      <h1>الإدارة</h1>
      {msg && <div className="msg">{msg}</div>}
      <div className="card"><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div><h2 style={{ margin: 0 }}>وظائف من القنوات</h2><div className="muted">يسحب أحدث الإعلانات من {CHANNELS.map(c => "@" + c).join("، ")} ويضيف الجديد بس.</div></div>
        <form action={importExternal}><button>سحب أحدث الوظائف</button></form></div>
        <table><tbody>{ext?.map((j: any) => (
          <tr key={j.id}><td>{j.title}<div className="muted">{new Date(j.posted_at).toLocaleDateString("ar")} · @{j.source}{j.hidden ? " · مخفية" : ""}</div></td>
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
