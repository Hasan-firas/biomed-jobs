import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";

async function markAll() {
  "use server";
  const { supabase, user } = await getUser();
  if (user) await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  revalidatePath("/", "layout");
}

// لوحة الإشعارات: الوظائف الجديدة وتحديثات الطلبات
export default async function Notifications({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "all" } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect("/auth/login");
  let q = supabase.from("notifications").select("*").not("link", "like", "/chat/%").order("created_at", { ascending: false }).limit(60);
  if (tab === "jobs") q = q.like("link", "/jobs/%");
  if (tab === "apps") q = q.not("link", "like", "/jobs/%");
  const { data: notes } = await q;
  const tabs = [["all", "الكل"], ["jobs", "وظائف جديدة"], ["apps", "طلباتي"]];

  return (
    <div className="card" style={{ maxWidth: 760, margin: "auto" }}>
      <div className="row" style={{ alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>الإشعارات</h1>
        {notes?.some((n: any) => !n.read) && <form action={markAll} style={{ flex: 0 }}><button className="sec" style={{ whiteSpace: "nowrap" }}>تعليم الكل كمقروء</button></form>}
      </div>
      <div className="tabs">{tabs.map(([k, v]) => <Link key={k} href={`/notifications?tab=${k}`} className={tab === k ? "on" : ""}>{v}</Link>)}</div>
      {notes?.length ? notes.map((n: any) => (
        <Link key={n.id} href={`/notifications/${n.id}`} className={`nitem ${n.read ? "" : "new"}`}>
          <span className="nicon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{n.link?.startsWith("/jobs/") ? <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></> : <><path d="M9 4h6v3H9z"/><path d="M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2"/></>}</svg></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{n.title}</b>
            <div className="muted" style={{ whiteSpace: "pre-wrap" }}>{n.body}</div>
            <div className="muted" style={{ fontSize: 12 }}>{new Date(n.created_at).toLocaleString("ar", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
          </div>
          {!n.read && <span className="dot" />}
        </Link>
      )) : <p className="muted">لا توجد إشعارات.</p>}
    </div>
  );
}
