import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import ConfirmButton from "./ConfirmButton";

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

export default async function Admin() {
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") redirect("/");
  const [{ data: cos }, { data: jobs }] = await Promise.all([
    supabase.from("companies").select("*").order("verified").order("created_at", { ascending: false }),
    supabase.from("jobs").select("id, title, country, companies(name)").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <>
      <h1>الإدارة</h1>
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
