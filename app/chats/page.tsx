import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

// صندوق المحادثات: كل الطلبات الي انفتحت بيها محادثة
export default async function Chats() {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/auth/login");
  const isCompany = profile?.role === "company";

  let q = supabase.from("applications")
    .select("id, status, profiles(full_name), jobs!inner(title, company_id, companies(name))")
    .in("status", ["interview", "hired"]);
  q = isCompany ? q.eq("jobs.company_id", user.id) : q.eq("applicant_id", user.id);
  const { data: apps } = await q;

  const ids = (apps ?? []).map((a: any) => a.id);
  const { data: msgs } = ids.length
    ? await supabase.from("messages").select("application_id, body, sender_id, read, created_at").in("application_id", ids).order("created_at", { ascending: false })
    : { data: [] as any[] };

  const rows = (apps ?? []).map((a: any) => {
    const mine = (msgs ?? []).filter((m: any) => m.application_id === a.id);
    return { a, last: mine[0], unread: mine.filter((m: any) => !m.read && m.sender_id !== user.id).length };
  }).sort((x, y) => (y.last?.created_at ?? "").localeCompare(x.last?.created_at ?? ""));

  return (
    <div className="card" style={{ maxWidth: 760, margin: "auto" }}>
      <h1>💬 المحادثات</h1>
      {rows.length ? rows.map(({ a, last, unread }) => (
        <Link key={a.id} href={`/chat/${a.id}`} className="inbox">
          <div className="co">{(isCompany ? a.profiles?.full_name : a.jobs?.companies?.name)?.[0] ?? "؟"}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{isCompany ? a.profiles?.full_name : a.jobs?.companies?.name}</b>
            <div className="muted">{a.jobs?.title}</div>
            <div className="muted last">{last ? (last.sender_id === user.id ? "أنت: " : "") + last.body : "لا توجد رسائل بعد"}</div>
          </div>
          {unread > 0 && <span className="count">{unread}</span>}
        </Link>
      )) : <p className="muted">لا توجد محادثات بعد. تنفتح المحادثة بعد الموافقة على المقابلة.</p>}
    </div>
  );
}
