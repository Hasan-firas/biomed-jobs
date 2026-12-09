import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { sendMessage } from "./actions";
import Refresher from "./Refresher";

export default async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/auth/login");
  // الاستعلامات بالتوازي بدل وحدة ورا وحدة
  const [{ data: a }, { data: ok }, { data: msgs }] = await Promise.all([
    supabase.from("applications").select("id, status, interview_details, applicant_id, profiles(full_name), jobs(id, title, companies(name))").eq("id", id).single(),
    supabase.rpc("can_chat", { app: Number(id) }),
    supabase.from("messages").select("*").eq("application_id", id).order("created_at"),
  ]);
  if (!a) notFound();
  const job: any = a.jobs, ap: any = a.profiles;
  const isCompany = profile?.role === "company";
  const peer = isCompany ? ap?.full_name : job?.companies?.name;

  if (!ok) return <div className="card">المحادثة تُفتح بعد موافقة الشركة على المقابلة. <Link href={isCompany ? `/company/jobs/${job?.id}` : "/me"}>رجوع</Link></div>;

  await Promise.all([
    supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("link", `/chat/${id}`).eq("read", false),
    supabase.from("messages").update({ read: true }).eq("application_id", id).neq("sender_id", user.id).eq("read", false),
  ]);

  return (
    <div className="card chat">
      <Refresher />
      <div className="chat-head">
        <Link href={isCompany ? `/company/jobs/${job?.id}` : "/me"} className="muted">→ رجوع</Link>
        <div><b>{peer}</b><div className="muted">{job?.title}</div></div>
      </div>
      {a.interview_details && <div className="note new"><b>📅 تفاصيل المقابلة</b><div style={{ whiteSpace: "pre-wrap" }}>{a.interview_details}</div></div>}
      <div className="msgs">
        {msgs?.length ? msgs.map((m: any) => (
          <div key={m.id} className={`bubble ${m.sender_id === user.id ? "me" : "them"}`}>
            <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
            <span>{new Date(m.created_at).toLocaleString("ar", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "numeric" })}{m.sender_id === user.id && (m.read ? " ✓✓" : " ✓")}</span>
          </div>
        )) : <p className="muted" style={{ textAlign: "center" }}>ابدأ المحادثة…</p>}
        <div id="end" />
      </div>
      <form action={sendMessage.bind(null, Number(id))} className="send">
        <textarea name="body" required maxLength={2000} placeholder="اكتب رسالتك…" />
        <button>إرسال</button>
      </form>
    </div>
  );
}
